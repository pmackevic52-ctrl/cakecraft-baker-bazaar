// Catalog and client-safe helpers for CakeCraft orders. Order rules themselves live in the database.
import type { Tables } from "@/integrations/supabase/types";

export type DessertType = "bento" | "classic" | "mousse" | "cupcakes";
export type OrderStatus = "open" | "discussion" | "in_work";
export type Author = "customer" | "chef";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  open: "Готов к заказу",
  discussion: "В обсуждении",
  in_work: "В работе",
};

export const DESSERT_TYPES: { id: DessertType; label: string; hint: string; sizes: string[] }[] = [
  { id: "bento", label: "Бенто-торт", hint: "Мини-торт на 1–2 персоны", sizes: ["350 г", "450 г", "600 г"] },
  { id: "classic", label: "Классический торт", hint: "Бисквитные коржи и крем", sizes: ["1,5 кг", "2 кг", "3 кг", "4 кг"] },
  { id: "mousse", label: "Муссовый торт", hint: "Гладкий, с зеркальной глазурью", sizes: ["1 кг", "1,5 кг", "2 кг"] },
  { id: "cupcakes", label: "Капкейки", hint: "Набор с кремовой шапочкой", sizes: ["6 шт", "9 шт", "12 шт"] },
];

export const FLAVORS: { id: string; label: string; sponge: string; cream: string }[] = [
  { id: "chocolate", label: "Шоколад", sponge: "#5a3a2c", cream: "#8f6149" },
  { id: "vanilla", label: "Ваниль", sponge: "#f1dca8", cream: "#fff6e0" },
  { id: "redvelvet", label: "Красный бархат", sponge: "#a8323e", cream: "#fbf1ea" },
  { id: "pistachio", label: "Фисташка-малина", sponge: "#b9c98a", cream: "#d9537a" },
  { id: "snickers", label: "Сникерс", sponge: "#7a4a2a", cream: "#d9a45b" },
  { id: "mango", label: "Манго-маракуйя", sponge: "#f6b441", cream: "#fbe3a0" },
];

export const TEXTURES: { id: string; label: string; hint: string }[] = [
  { id: "airy", label: "Нежный и воздушный", hint: "Лёгкий бисквит, много крема" },
  { id: "dense", label: "Плотный и сытный", hint: "Насыщенные коржи, меньше воздуха" },
  { id: "mousse", label: "Муссовый/тающий", hint: "Шелковистая текстура, тает во рту" },
  { id: "crunchy", label: "С хрустящим слоем", hint: "Пралине или карамельный хруст внутри" },
];

export const COLORS: { id: string; label: string; hex: string }[] = [
  { id: "cream", label: "Сливочный", hex: "#f6ead9" },
  { id: "rose", label: "Пыльная роза", hex: "#e3b5b0" },
  { id: "peach", label: "Персик", hex: "#f5c9a6" },
  { id: "pistachio", label: "Фисташка", hex: "#c9d6b0" },
  { id: "sky", label: "Небесный", hex: "#bfd6e4" },
  { id: "lavender", label: "Лаванда", hex: "#cfc3e3" },
  { id: "white", label: "Белый", hex: "#fffdf9" },
  { id: "chocolate", label: "Шоколад", hex: "#6b4636" },
];

export const STYLES = ["Минимализм", "Ягоды", "Надпись", "Акварель", "3D-декор"] as const;
export const MAX_FLAVORS = 2;

export interface CakeSpec {
  type: DessertType;
  size: string;
  flavors: string[];
  texture: string;
  color: string;
  styles: string[];
  inscription: string;
  deadline: string; // ISO date, yyyy-mm-dd
}

export function isDessertType(value: string): value is DessertType {
  return DESSERT_TYPES.some((t) => t.id === value);
}
export const typeLabel = (id: DessertType) => DESSERT_TYPES.find((t) => t.id === id)?.label ?? id;
export const flavorLabel = (id: string) => FLAVORS.find((f) => f.id === id)?.label ?? id;
export const textureLabel = (id: string) => TEXTURES.find((t) => t.id === id)?.label ?? id;
export const colorLabel = (id: string) => COLORS.find((c) => c.id === id)?.label ?? id;
export const colorHex = (id: string | null) => COLORS.find((c) => c.id === id)?.hex ?? "#f3e6d6";
export function sizeIndex(type: DessertType, size: string | null): number {
  const sizes = DESSERT_TYPES.find((t) => t.id === type)?.sizes ?? [];
  return Math.max(0, size ? sizes.indexOf(size) : 0);
}

const MONTHS = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];
/** Formats yyyy-mm-dd without Date, so server and browser always agree. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  const month = MONTHS[Number(m) - 1];
  if (!y || !d || !month) return iso;
  return `${Number(d)} ${month} ${y}`;
}

export interface Order {
  id: string;
  customerId: string | null;
  customerName: string;
  location: string;
  spec: CakeSpec;
  status: OrderStatus;
  chefId: string | null;
  chefName: string | null;
}

export interface ChatMessage {
  id: number;
  author: Author;
  body: string;
  price: number | null;
  createdAt: string;
}

export function toOrder(row: Tables<"orders">): Order {
  return {
    id: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    location: row.location,
    status: row.status === "discussion" || row.status === "in_work" ? row.status : "open",
    chefId: row.chef_id,
    chefName: row.chef_name,
    spec: {
      type: isDessertType(row.dessert_type) ? row.dessert_type : "classic",
      size: row.size,
      flavors: row.flavors,
      texture: row.texture,
      color: row.color,
      styles: row.styles,
      inscription: row.inscription,
      deadline: row.deadline,
    },
  };
}

export function toMessage(row: Tables<"messages">): ChatMessage {
  return {
    id: row.id,
    author: row.author === "chef" ? "chef" : "customer",
    body: row.body,
    price: row.price,
    createdAt: row.created_at,
  };
}

// --- Constructor draft ---

export interface Draft {
  type: DessertType | null;
  size: string | null;
  flavors: string[];
  texture: string | null;
  color: string | null;
  styles: string[];
  inscription: string;
  deadline: string;
}

export const emptyDraft: Draft = {
  type: null,
  size: null,
  flavors: [],
  texture: null,
  color: null,
  styles: [],
  inscription: "",
  deadline: "",
};

/** A flavor toggles on and off; at most MAX_FLAVORS can be combined. */
export function toggleFlavor(flavors: string[], id: string): string[] {
  if (flavors.includes(id)) return flavors.filter((f) => f !== id);
  if (flavors.length >= MAX_FLAVORS) return flavors;
  return [...flavors, id];
}

export function stepValid(draft: Draft, step: number): boolean {
  if (step === 0) return draft.type !== null && draft.size !== null;
  if (step === 1) return draft.flavors.length > 0;
  if (step === 2) return draft.texture !== null;
  return draft.color !== null && /^\d{4}-\d{2}-\d{2}$/.test(draft.deadline);
}

/** The order can be published only when every step is complete. */
export function specFromDraft(draft: Draft): CakeSpec | null {
  if (![0, 1, 2, 3].every((s) => stepValid(draft, s))) return null;
  if (!draft.type || !draft.size || !draft.texture || !draft.color) return null;
  return {
    type: draft.type,
    size: draft.size,
    flavors: draft.flavors,
    texture: draft.texture,
    color: draft.color,
    styles: draft.styles,
    inscription: draft.inscription.trim().slice(0, 60),
    deadline: draft.deadline,
  };
}
