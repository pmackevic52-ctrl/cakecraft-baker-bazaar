import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { CakeSlice } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { AppNav } from "@/components/app-nav";
import { OrderCard, StatusBadge } from "@/components/order-card";
import { myOrdersQuery, useOrdersRealtime } from "@/lib/queries";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  COLORS,
  DESSERT_TYPES,
  FLAVORS,
  STYLES,
  TEXTURES,
  emptyDraft,
  specFromDraft,
  stepValid,
  toggleFlavor,
  type Draft,
} from "@/lib/orders";
import { CakePreview } from "@/components/cake-preview";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/create")({
  component: CreatePage,
  head: () => ({ meta: [{ title: "Создать десерт — CakeCraft" }] }),
});

function CreatePage() {
  useOrdersRealtime();
  return (
    <div className="min-h-screen">
      <AppNav />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-3xl font-bold">Создать десерт</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Соберите торт мечты за четыре шага — предложение кондитеров появится в чате.
        </p>
        <Constructor />
      </main>
    </div>
  );
}

const STEP_TITLES = ["Тип десерта", "Вкусы и начинка", "Текстура", "Стиль и надпись"];

function Constructor() {
  const { userId } = useAuth();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const spec = specFromDraft(draft);
  const valid = stepValid(draft, step);
  const { data: myOrders } = useQuery({ ...myOrdersQuery(userId ?? ""), enabled: userId !== null });

  const publish = async () => {
    if (!userId || !spec) return;
    setBusy(true);
    const { error } = await supabase.from("orders").insert({
      customer_id: undefined,
      customer_name: undefined,
      location: "Брест",
      dessert_type: spec.type,
      size: spec.size,
      flavors: spec.flavors,
      texture: spec.texture,
      color: spec.color,
      styles: spec.styles,
      inscription: spec.inscription,
      deadline: spec.deadline,
    } as never);
    setBusy(false);
    if (error) {
      toast.error("Не удалось опубликовать заказ. Попробуйте ещё раз.");
      return;
    }
    toast.success("Заказ опубликован в ленте!");
    setDraft(emptyDraft);
    setStep(0);
    await queryClient.invalidateQueries({ queryKey: ["orders"] });
  };

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card>
        <CardContent className="space-y-6 pt-6">
          <div className="flex items-center gap-2">
            {STEP_TITLES.map((title, i) => (
              <button
                key={title}
                onClick={() => setStep(i)}
                className={`flex-1 rounded-full px-2 py-1.5 text-xs font-semibold transition-colors ${
                  i === step
                    ? "bg-primary text-primary-foreground"
                    : i < step
                      ? "bg-success-soft text-success"
                      : "bg-secondary text-secondary-foreground"
                }`}
              >
                {i + 1}. {title}
              </button>
            ))}
          </div>

          {step === 0 && (
            <StepType
              type={draft.type}
              size={draft.size}
              onType={(type) => setDraft((d) => ({ ...d, type, size: null }))}
              onSize={(size) => setDraft((d) => ({ ...d, size }))}
            />
          )}
          {step === 1 && (
            <StepFlavors flavors={draft.flavors} onToggle={(id) => setDraft((d) => ({ ...d, flavors: toggleFlavor(d.flavors, id) }))} />
          )}
          {step === 2 && (
            <StepTexture texture={draft.texture} onPick={(texture) => setDraft((d) => ({ ...d, texture }))} />
          )}
          {step === 3 && <StepStyle draft={draft} setDraft={setDraft} />}

          <div className="flex items-center justify-between border-t border-border/60 pt-4">
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
              Назад
            </Button>
            {step < 3 ? (
              <Button onClick={() => setStep((s) => s + 1)} disabled={!valid}>
                Далее
              </Button>
            ) : (
              <Button onClick={() => void publish()} disabled={!spec || busy}>
                {busy ? "Публикуем…" : "Опубликовать заказ"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card className="sticky top-20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Ваш десерт</h2>
              <StatusBadge status="open" />
            </div>
            <CakePreview cake={draft} className="mt-2" />
            <dl className="mt-2 space-y-1.5 text-sm">
              {draft.type && (
                <Row label="Тип" value={`${DESSERT_TYPES.find((t) => t.id === draft.type)?.label}, ${draft.size ?? "—"}`} />
              )}
              {draft.flavors.length > 0 && (
                <Row label="Вкусы" value={draft.flavors.map((f) => FLAVORS.find((fl) => fl.id === f)?.label ?? f).join(" + ")} />
              )}
              {draft.texture && <Row label="Текстура" value={TEXTURES.find((t) => t.id === draft.texture)?.label ?? draft.texture} />}
              {draft.color && <Row label="Цвет" value={COLORS.find((c) => c.id === draft.color)?.label ?? draft.color} />}
              {draft.styles.length > 0 && <Row label="Стиль" value={draft.styles.join(", ")} />}
              {draft.deadline && <Row label="Срок" value={draft.deadline} />}
            </dl>
          </CardContent>
        </Card>

        {userId && myOrders && myOrders.length > 0 && (
          <Card>
            <CardContent className="pt-6">
              <h2 className="font-display text-lg font-semibold">Мои заказы</h2>
              <ul className="mt-3 space-y-2">
                {myOrders.slice(0, 5).map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-sm">
                    <span className="truncate">
                      {DESSERT_TYPES.find((t) => t.id === o.spec.type)?.label}, {o.spec.size}
                    </span>
                    <StatusBadge status={o.status} />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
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

function OptionCard({
  selected,
  onClick,
  title,
  hint,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  hint?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xl border-2 p-4 text-left transition-all hover:shadow-sm ${
        selected ? "border-primary bg-secondary/50" : "border-border bg-card"
      }`}
    >
      <div className="font-semibold">{title}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </button>
  );
}

function StepType({
  type,
  size,
  onType,
  onSize,
}: {
  type: string | null;
  size: string | null;
  onType: (t: Draft["type"]) => void;
  onSize: (s: string) => void;
}) {
  const active = DESSERT_TYPES.find((t) => t.id === type);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {DESSERT_TYPES.map((t) => (
          <OptionCard key={t.id} selected={type === t.id} onClick={() => onType(t.id)} title={t.label} hint={t.hint} />
        ))}
      </div>
      {active && (
        <div>
          <Label className="mb-2 block">Вес / размер</Label>
          <div className="flex flex-wrap gap-2">
            {active.sizes.map((s) => (
              <button
                key={s}
                onClick={() => onSize(s)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                  size === s ? "border-primary bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StepFlavors({ flavors, onToggle }: { flavors: string[]; onToggle: (id: string) => void }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Можно выбрать до двух вкусов.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {FLAVORS.map((f) => (
          <OptionCard
            key={f.id}
            selected={flavors.includes(f.id)}
            onClick={() => onToggle(f.id)}
            title={f.label}
          />
        ))}
      </div>
    </div>
  );
}

function StepTexture({ texture, onPick }: { texture: string | null; onPick: (t: string) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {TEXTURES.map((t) => (
        <OptionCard key={t.id} selected={texture === t.id} onClick={() => onPick(t.id)} title={t.label} hint={t.hint} />
      ))}
    </div>
  );
}

function StepStyle({ draft, setDraft }: { draft: Draft; setDraft: (fn: (d: Draft) => Draft) => void }) {
  const toggleStyle = (s: string) =>
    setDraft((d) => ({
      ...d,
      styles: d.styles.includes(s) ? d.styles.filter((x) => x !== s) : [...d.styles, s],
    }));
  return (
    <div className="space-y-4">
      <div>
        <Label className="mb-2 block">Цвет покрытия</Label>
        <div className="flex flex-wrap gap-2.5">
          {COLORS.map((c) => (
            <button
              key={c.id}
              title={c.label}
              onClick={() => setDraft((d) => ({ ...d, color: c.id }))}
              className={`h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 ${
                draft.color === c.id ? "scale-110 ring-2 ring-primary ring-offset-2" : ""
              }`}
              style={{ background: c.hex }}
            />
          ))}
        </div>
      </div>
      <div>
        <Label className="mb-2 block">Стиль</Label>
        <div className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <button
              key={s}
              onClick={() => toggleStyle(s)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                draft.styles.includes(s)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="inscription">Надпись (необязательно)</Label>
          <Input
            id="inscription"
            maxLength={60}
            placeholder="С днём рождения!"
            value={draft.inscription}
            onChange={(e) => setDraft((d) => ({ ...d, inscription: e.target.value }))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="deadline">Дата к которой нужен торт</Label>
          <Input
            id="deadline"
            type="date"
            required
            value={draft.deadline}
            onChange={(e) => setDraft((d) => ({ ...d, deadline: e.target.value }))}
          />
        </div>
      </div>
    </div>
  );
}
