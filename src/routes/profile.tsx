import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, FileUp, Loader2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { AppNav } from "@/components/app-nav";
import { OrderCard } from "@/components/order-card";
import { BidDialog } from "@/components/bid-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { myDealsQuery, profileQuery, useOrdersRealtime, verificationQuery } from "@/lib/queries";
import type { Order } from "@/lib/orders";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
  head: () => ({ meta: [{ title: "Профиль кондитера — CakeCraft" }] }),
});

function ProfilePage() {
  useOrdersRealtime();
  const { userId } = useAuth();
  const [bidding, setBidding] = useState<Order | null>(null);

  const { data: profile } = useQuery({ ...profileQuery(userId ?? ""), enabled: userId !== null });
  const { data: verification } = useQuery({
    ...verificationQuery(userId ?? ""),
    enabled: userId !== null,
  });
  const { data: deals, isPending: dealsPending } = useQuery({
    ...myDealsQuery(userId ?? ""),
    enabled: userId !== null,
  });

  return (
    <div className="min-h-screen">
      <AppNav />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        <div>
          <h1 className="font-display text-3xl font-bold">Профиль кондитера</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {profile?.displayName ? `Вы вошли как ${profile.displayName}.` : "Войдите, чтобы брать заказы."}
          </p>
        </div>

        {!userId ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Войдите в аккаунт, чтобы подтвердить статус кондитера и брать заказы.
            </CardContent>
          </Card>
        ) : (
          <>
            <VerificationCard
              userId={userId}
              verified={verification?.verified ?? false}
              registration={verification?.registration ?? null}
              medical={verification?.medical ?? null}
            />

            <Card>
              <CardHeader>
                <CardTitle>Мои сделки</CardTitle>
                <CardDescription>Заказы, где вы выступаете кондитером.</CardDescription>
              </CardHeader>
              <CardContent>
                {dealsPending ? (
                  <Skeleton className="h-24 rounded-xl" />
                ) : deals && deals.length > 0 ? (
                  <div className="grid gap-5 sm:grid-cols-2">
                    {deals.map((o) => (
                      <OrderCard key={o.id} order={o} onTake={setBidding} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Пока нет сделок. Возьмите заказ в ленте — он появится здесь.
                  </p>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>

      {bidding && <BidDialog order={bidding} open onOpenChange={(v) => !v && setBidding(null)} />}
    </div>
  );
}

function VerificationCard({
  userId,
  verified,
  registration,
  medical,
}: {
  userId: string;
  verified: boolean;
  registration: string | null;
  medical: string | null;
}) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["verification", userId] });

  const upload = useMutation({
    mutationFn: async ({ kind, file }: { kind: "registration" | "medical"; file: File }) => {
      const path = `${userId}/${kind}-${file.name}`;
      const { error: upErr } = await supabase.storage
        .from("verification-docs")
        .upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const column = kind === "registration" ? "registration_path" : "medical_path";
      const { error } = await supabase.from("chef_verifications").upsert({
        user_id: userId,
        [column]: path,
        submitted: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Документ загружен.");
      void refresh();
    },
    onError: () => toast.error("Не удалось загрузить документ. Попробуйте ещё раз."),
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Верификация мастера</CardTitle>
          {verified ? (
            <span className="flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-sm font-semibold text-success">
              <BadgeCheck className="h-4 w-4" />
              Проверенный мастер
            </span>
          ) : (
            <span className="rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">
              Документы не подтверждены
            </span>
          )}
        </div>
        <CardDescription>
          Загрузите оба документа, чтобы получить значок «ИП / Самозанятый подтвержден» и брать заказы.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <DocSlot
          label="Свидетельство ИП / Чек самозанятого НПД"
          uploaded={registration !== null}
          busy={upload.isPending && upload.variables?.kind === "registration"}
          onFile={(file) => upload.mutate({ kind: "registration", file })}
        />
        <DocSlot
          label="Медицинская справка"
          uploaded={medical !== null}
          busy={upload.isPending && upload.variables?.kind === "medical"}
          onFile={(file) => upload.mutate({ kind: "medical", file })}
        />
        {verified && (
          <p className="sm:col-span-2 rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
            Все документы на месте — можно брать заказы в ленте!
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function DocSlot({
  label,
  uploaded,
  busy,
  onFile,
}: {
  label: string;
  uploaded: boolean;
  busy: boolean;
  onFile: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="rounded-xl border-2 border-dashed border-border p-5 text-center">
      <FileUp className="mx-auto h-6 w-6 text-muted-foreground" />
      <p className="mt-2 text-sm font-medium">{label}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {uploaded ? "Документ загружен" : "Файл ещё не загружен"}
      </p>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept="image/*,.pdf"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
      <Button
        variant="secondary"
        size="sm"
        className="mt-3"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        {uploaded ? "Заменить" : "Загрузить"}
      </Button>
    </div>
  );
}
