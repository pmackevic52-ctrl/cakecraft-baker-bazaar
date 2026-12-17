import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AppNav } from "@/components/app-nav";
import { OrderCard } from "@/components/order-card";
import { BidDialog } from "@/components/bid-dialog";
import { feedQuery, useOrdersRealtime } from "@/lib/queries";
import { DESSERT_TYPES, type Order } from "@/lib/orders";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/")({
  component: FeedPage,
  head: () => ({
    meta: [
      { title: "Лента заказов — CakeCraft" },
      { name: "description", content: "Заказы на авторские торты от заказчиков Бреста" },
    ],
  }),
});

const FILTERS = [{ id: "all", label: "Все" }, ...DESSERT_TYPES.map((t) => ({ id: t.id, label: t.label }))];

function FeedPage() {
  useOrdersRealtime();
  const { data: orders, isPending, error } = useQuery(feedQuery);
  const [filter, setFilter] = useState<string>("all");
  const [bidding, setBidding] = useState<Order | null>(null);

  const visible = (orders ?? []).filter((o) => filter === "all" || o.spec.type === filter);

  return (
    <div className="min-h-screen">
      <AppNav />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-3xl font-bold">Лента заказов</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Свежие десерты от заказчиков Бреста — выберите заказ и предложите свою цену.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                filter === f.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-secondary-foreground hover:bg-secondary"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isPending ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-96 rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <p className="mt-10 text-center text-sm text-muted-foreground">
            Не удалось загрузить ленту. Обновите страницу через минуту.
          </p>
        ) : visible.length === 0 ? (
          <p className="mt-10 text-center text-sm text-muted-foreground">
            Пока нет заказов с такими фильтрами.
          </p>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((order) => (
              <OrderCard key={order.id} order={order} onTake={setBidding} />
            ))}
          </div>
        )}
      </main>

      {bidding && <BidDialog order={bidding} open onOpenChange={(v) => !v && setBidding(null)} />}
    </div>
  );
}
