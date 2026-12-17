import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { verificationQuery } from "@/lib/queries";
import type { Order } from "@/lib/orders";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const ERROR_TEXT: Record<string, string> = {
  not_verified: "Сначала подтвердите статус кондитера в профиле.",
  order_not_available: "Увы, этот заказ уже занят другим мастером.",
  invalid_price: "Укажите корректную цену от 1 до 100 000 BYN.",
  not_authenticated: "Войдите, чтобы брать заказы.",
};

export function BidDialog({ order, open, onOpenChange }: { order: Order; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { userId } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: verification } = useQuery({ ...verificationQuery(userId ?? ""), enabled: userId !== null });
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!userId) return;
    const value = Number(price.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Укажите цену в BYN");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("take_order", {
      p_order_id: order.id,
      p_price: value,
      p_message: message,
    });
    setBusy(false);
    if (error) {
      toast.error(ERROR_TEXT[error.message] ?? "Не удалось предложить цену. Попробуйте ещё раз.");
      return;
    }
    toast.success("Предложение отправлено! Заказчик увидит его в чате.");
    onOpenChange(false);
    await queryClient.invalidateQueries({ queryKey: ["orders"] });
    void navigate({ to: "/deal/$orderId", params: { orderId: order.id } });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Взяться за заказ</DialogTitle>
          <DialogDescription>
            {order.spec.inscription ? `«${order.spec.inscription}» · ` : ""}
            {order.customerName}, {order.location}. Ваше предложение увидит заказчик в чате.
          </DialogDescription>
        </DialogHeader>

        {verification && !verification.verified && (
          <p className="rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
            Чтобы брать заказы, подтвердите статус кондитера — загрузите документы во вкладке «Я Кондитер».
          </p>
        )}

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bid-price">Ваша цена, BYN</Label>
            <Input
              id="bid-price"
              inputMode="decimal"
              placeholder="Например, 85"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bid-message">Короткое сообщение</Label>
            <Textarea
              id="bid-message"
              rows={3}
              maxLength={2000}
              placeholder="Расскажите, как приготовите десерт"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            Отмена
          </Button>
          <Button onClick={() => void submit()} disabled={busy || !price.trim()}>
            {busy ? "Отправляем…" : "Отправить предложение"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
