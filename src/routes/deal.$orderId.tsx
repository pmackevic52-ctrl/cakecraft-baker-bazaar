import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppNav } from "@/components/app-nav";
import { CakePreview } from "@/components/cake-preview";
import { StatusBadge } from "@/components/order-card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { messagesQuery, orderQuery, useDealRealtime } from "@/lib/queries";
import {
  colorLabel,
  flavorLabel,
  formatDate,
  textureLabel,
  typeLabel,
  type Author,
} from "@/lib/orders";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/deal/$orderId")({
  component: DealPage,
  head: () => ({ meta: [{ title: "Обсуждение заказа — CakeCraft" }] }),
});

function DealPage() {
  const { orderId } = Route.useParams();
  const { userId } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  useDealRealtime(orderId);

  const { data: order, isPending, error } = useQuery(orderQuery(orderId));
  const { data: messages } = useQuery(messagesQuery(orderId));

  const confirm = useMutation({
    mutationFn: () => supabase.rpc("confirm_order", { p_order_id: orderId }),
    onSuccess: async () => {
      toast.success("Заказ подтверждён — теперь он в работе!");
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: () => toast.error("Не удалось подтвердить заказ."),
  });

  const cancel = useMutation({
    mutationFn: () => supabase.rpc("cancel_deal", { p_order_id: orderId }),
    onSuccess: async () => {
      toast.info("Сделка отменена, заказ вернулся в ленту.");
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      void navigate({ to: "/" });
    },
    onError: () => toast.error("Не удалось отменить сделку."),
  });

  if (isPending) {
    return (
      <div className="min-h-screen">
        <AppNav />
        <main className="mx-auto max-w-6xl space-y-4 px-4 py-8">
          <Skeleton className="h-10 w-64" />
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-96 rounded-2xl" />
            <Skeleton className="h-96 rounded-2xl" />
          </div>
        </main>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen">
        <AppNav />
        <main className="mx-auto max-w-6xl px-4 py-16 text-center">
          <p className="text-muted-foreground">Заказ не найден или обсуждение закрыто.</p>
          <Button variant="secondary" className="mt-4" onClick={() => void navigate({ to: "/" })}>
            В ленту заказов
          </Button>
        </main>
      </div>
    );
  }

  const isParticipant = userId !== null && (order.customerId === userId || order.chefId === userId);
  const inProgress = order.status === "in_work";

  return (
    <div className="min-h-screen">
      <AppNav />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Обсуждение заказа</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {order.customerName} · {order.location}
              {order.chefName ? ` · кондитер ${order.chefName}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            {isParticipant && order.status === "discussion" && (
              <>
                <Button onClick={() => confirm.mutate()} disabled={confirm.isPending}>
                  Подтвердить заказ
                </Button>
                <Button variant="outline" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
                  Отказаться от сделки
                </Button>
              </>
            )}
            {isParticipant && inProgress && (
              <Button variant="outline" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
                Отказаться от сделки
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[400px_1fr]">
          <Card className="h-fit">
            <CardContent className="pt-6">
              <div className="rounded-xl bg-secondary/50">
                <CakePreview cake={order.spec} />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold">
                {typeLabel(order.spec.type)} · {order.spec.size}
              </h2>
              <dl className="mt-3 space-y-1.5 text-sm">
                <Row label="Вкусы" value={order.spec.flavors.map(flavorLabel).join(" + ")} />
                <Row label="Текстура" value={textureLabel(order.spec.texture)} />
                <Row label="Цвет покрытия" value={colorLabel(order.spec.color)} />
                {order.spec.styles.length > 0 && <Row label="Стиль" value={order.spec.styles.join(", ")} />}
                {order.spec.inscription && <Row label="Надпись" value={`«${order.spec.inscription}»`} />}
                <Row label="Дата" value={formatDate(order.spec.deadline)} />
              </dl>
              <Button variant="ghost" className="mt-4 w-full" onClick={() => void navigate({ to: "/" })}>
                <ArrowLeft className="h-4 w-4" />
                В ленту заказов
              </Button>
            </CardContent>
          </Card>

          <Card className="flex h-[560px] flex-col">
            <CardContent className="flex flex-1 flex-col pt-6">
              {messages && messages.length > 0 ? (
                <ChatThread messages={messages} currentUserId={userId} chefName={order.chefName ?? "Кондитер"} />
              ) : (
                <div className="flex flex-1 items-center justify-center text-center text-sm text-muted-foreground">
                  {messages
                    ? "Сообщений пока нет — напишите первым."
                    : "Чат недоступен: он виден только участникам сделки."}
                </div>
              )}
              {isParticipant && !inProgress && <ChatComposer orderId={orderId} author={order.customerId === userId ? "customer" : "chef"} />}
              {inProgress && (
                <p className="border-t border-border/60 pt-3 text-center text-xs text-muted-foreground">
                  Сделка подтверждена. Чат закрыт для новых сообщений.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

interface Message {
  id: number;
  author: Author;
  body: string;
  price: number | null;
  createdAt: string;
}

function ChatThread({
  messages,
  currentUserId,
  chefName,
}: {
  messages: Message[];
  currentUserId: string | null;
  chefName: string;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  return (
    <div className="flex-1 space-y-3 overflow-y-auto pr-1">
      {messages.map((m) => {
        const mine = m.author === "customer" ? currentUserId !== null : false;
        const isChef = m.author === "chef";
        return (
          <div key={m.id} className={`flex ${isChef ? "justify-start" : "justify-end"}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                isChef ? "bg-secondary text-secondary-foreground" : "bg-primary text-primary-foreground"
              }`}
            >
              <div className="mb-0.5 flex items-center gap-1 text-xs font-semibold opacity-80">
                {isChef && <BadgeCheck className="h-3.5 w-3.5 text-success" />}
                {isChef ? chefName : "Заказчик"}
              </div>
              {m.price !== null && (
                <div className="font-display text-base font-bold">Предложение: {m.price} BYN</div>
              )}
              <p className="whitespace-pre-wrap">{m.body}</p>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}

function ChatComposer({ orderId, author }: { orderId: string; author: Author }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setBusy(true);
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("messages").insert({
      order_id: orderId,
      sender_id: userData.user?.id ?? "",
      author,
      body: text,
    });
    setBusy(false);
    if (error) {
      toast.error("Сообщение не отправилось. Попробуйте ещё раз.");
      return;
    }
    setBody("");
    await queryClient.invalidateQueries({ queryKey: ["messages", orderId] });
  };

  return (
    <form className="flex gap-2 border-t border-border/60 pt-3" onSubmit={send}>
      <Input
        placeholder="Напишите сообщение…"
        maxLength={2000}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <Button type="submit" disabled={busy || !body.trim()}>
        Отправить
      </Button>
    </form>
  );
}
