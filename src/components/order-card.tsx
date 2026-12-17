import { Link } from "@tanstack/react-router";
import { MapPin, CalendarDays } from "lucide-react";

import { CakePreview } from "@/components/cake-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  STATUS_LABEL,
  flavorLabel,
  formatDate,
  textureLabel,
  typeLabel,
  type Order,
} from "@/lib/orders";

export function StatusBadge({ status }: { status: Order["status"] }) {
  const cls =
    status === "open"
      ? "bg-success-soft text-success"
      : status === "discussion"
        ? "bg-accent text-accent-foreground"
        : "bg-primary text-primary-foreground";
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>{STATUS_LABEL[status]}</span>;
}

export function OrderCard({ order, onTake }: { order: Order; onTake?: (order: Order) => void }) {
  return (
    <Card className="overflow-hidden pt-0 transition-shadow hover:shadow-[var(--shadow-soft)]">
      <div className="border-b border-border/60 bg-gradient-to-b from-secondary/60 to-card">
        <CakePreview cake={order.spec} />
      </div>
      <CardContent className="space-y-3 pt-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold leading-tight">
              {typeLabel(order.spec.type)} · {order.spec.size}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              {order.customerName} · {order.location}
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {order.spec.flavors.map((f) => (
            <Badge key={f} variant="secondary" className="font-normal">
              {flavorLabel(f)}
            </Badge>
          ))}
          <Badge variant="outline" className="font-normal">
            {textureLabel(order.spec.texture)}
          </Badge>
          {order.spec.styles.map((s) => (
            <Badge key={s} variant="outline" className="font-normal text-rose-foreground">
              {s}
            </Badge>
          ))}
        </div>

        {order.spec.inscription && (
          <p className="text-sm italic text-muted-foreground">«{order.spec.inscription}»</p>
        )}

        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays className="h-4 w-4 text-rose" />
          К дате: {formatDate(order.spec.deadline)}
        </p>

        {order.chefName && (
          <p className="text-sm font-medium text-success">
            Кондитер: {order.chefName} {order.status === "in_work" ? "· в работе" : ""}
          </p>
        )}

        {onTake && order.status === "open" && !order.chefId && (
          <Button className="w-full" onClick={() => onTake(order)}>
            Взяться за заказ
          </Button>
        )}
        {order.status !== "open" && (
          <Button asChild variant="secondary" className="w-full">
            <Link to="/deal/$orderId" params={{ orderId: order.id }}>
              Открыть обсуждение
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
