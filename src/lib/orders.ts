// Domain data and rules for CakeCraft orders. Pure and client-safe: the reducer is unit-tested.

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

export interface ChatMessage {
  id: number;
  author: Author;
  text: string;
  time: string;
}

export interface Deal {
  chefName: string;
  verified: boolean;
  mine: boolean;
  price: number;
  messages: ChatMessage[];
}

export interface Order {
  id: string;
  customer: string;
  location: string;
  mine: boolean;
  spec: CakeSpec;
  status: OrderStatus;
  deal: Deal | null;
}

export type DocKind = "registration" | "medical";

export interface ChefProfile {
  name: string;
  docs: Record<DocKind, string | null>;
  verified: boolean;
}

export interface AppState {
  orders: Order[];
  chef: ChefProfile;
  nextId: number;
}

export type Action =
  | { type: "publish"; spec: CakeSpec }
  | { type: "take"; orderId: string; price: number; message: string; time: string }
  | { type: "message"; orderId: string; author: Author; text: string; time: string }
  | { type: "confirm"; orderId: string }
  | { type: "cancel"; orderId: string }
  | { type: "setChefName"; name: string }
  | { type: "setDoc"; doc: DocKind; fileName: string | null }
  | { type: "submitVerification" };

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

function mapOrder(state: AppState, orderId: string, fn: (order: Order) => Order): AppState {
  return { ...state, orders: state.orders.map((o) => (o.id === orderId ? fn(o) : o)) };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "publish": {
      const order: Order = {
        id: `o${state.nextId}`,
        customer: "Вы",
        location: "Брест",
        mine: true,
        spec: action.spec,
        status: "open",
        deal: null,
      };
      return { ...state, orders: [order, ...state.orders], nextId: state.nextId + 1 };
    }
    case "take": {
      // Only verified chefs may bid, and only on orders that are free.
      if (!state.chef.verified || !(action.price > 0)) return state;
      return mapOrder(state, action.orderId, (o) => {
        if (o.status !== "open") return o;
        const text = action.message.trim() || "Здравствуйте! Готов(а) взяться за ваш заказ.";
        return {
          ...o,
          status: "discussion",
          deal: {
            chefName: state.chef.name.trim() || "Кондитер",
            verified: true,
            mine: true,
            price: action.price,
            messages: [{ id: 1, author: "chef", text, time: action.time }],
          },
        };
      });
    }
    case "message": {
      const text = action.text.trim();
      if (!text) return state;
      return mapOrder(state, action.orderId, (o) => {
        if (!o.deal) return o;
        const message: ChatMessage = {
          id: o.deal.messages.length + 1,
          author: action.author,
          text,
          time: action.time,
        };
        return { ...o, deal: { ...o.deal, messages: [...o.deal.messages, message] } };
      });
    }
    case "confirm":
      return mapOrder(state, action.orderId, (o) =>
        o.status === "discussion" && o.deal ? { ...o, status: "in_work" } : o,
      );
    case "cancel":
      // Cancelling drops the chef and the chat and puts the order back in the feed.
      return mapOrder(state, action.orderId, (o) =>
        o.deal ? { ...o, status: "open", deal: null } : o,
      );
    case "setChefName":
      return { ...state, chef: { ...state.chef, name: action.name } };
    case "setDoc":
      return {
        ...state,
        chef: { ...state.chef, docs: { ...state.chef.docs, [action.doc]: action.fileName } },
      };
    case "submitVerification": {
      const { registration, medical } = state.chef.docs;
      if (!registration || !medical) return state;
      return { ...state, chef: { ...state.chef, verified: true } };
    }
  }
}

export const initialState: AppState = {
  nextId: 5,
  chef: { name: "Мария Савчук", docs: { registration: null, medical: null }, verified: false },
  orders: [
    {
      id: "o1",
      customer: "Ольга",
      location: "Брест, Центр",
      mine: false,
      status: "open",
      deal: null,
      spec: {
        type: "classic",
        size: "2 кг",
        flavors: ["pistachio"],
        texture: "airy",
        color: "rose",
        styles: ["Ягоды", "Надпись"],
        inscription: "С днём рождения!",
        deadline: "2026-12-24",
      },
    },
    {
      id: "o2",
      customer: "Дмитрий",
      location: "Брест, Речица",
      mine: false,
      status: "open",
      deal: null,
      spec: {
        type: "bento",
        size: "450 г",
        flavors: ["snickers"],
        texture: "dense",
        color: "chocolate",
        styles: ["Минимализм", "Надпись"],
        inscription: "Люблю тебя",
        deadline: "2026-12-20",
      },
    },
    {
      id: "o3",
      customer: "Кристина",
      location: "Брест, Восток",
      mine: false,
      status: "discussion",
      deal: {
        chefName: "Алеся Ковальчук",
        verified: true,
        mine: false,
        price: 120,
        messages: [
          { id: 1, author: "chef", text: "Здравствуйте! Сделаю муссовый с манго и маракуйей, зеркальная глазурь в голубых тонах. 120 BYN с доставкой по Бресту.", time: "14:02" },
          { id: 2, author: "customer", text: "Добрый день! Звучит отлично. А можно акварельные разводы чуть нежнее, без ярких пятен?", time: "14:10" },
          { id: 3, author: "chef", text: "Конечно, сделаю полупрозрачные переходы. Пришлю эскиз вечером.", time: "14:13" },
        ],
      },
      spec: {
        type: "mousse",
        size: "1,5 кг",
        flavors: ["mango"],
        texture: "mousse",
        color: "sky",
        styles: ["Акварель"],
        inscription: "",
        deadline: "2026-12-31",
      },
    },
    {
      id: "o4",
      customer: "Виктория",
      location: "Брест, Ковалёво",
      mine: false,
      status: "open",
      deal: null,
      spec: {
        type: "cupcakes",
        size: "12 шт",
        flavors: ["redvelvet", "vanilla"],
        texture: "airy",
        color: "lavender",
        styles: ["Ягоды", "3D-декор"],
        inscription: "",
        deadline: "2027-01-07",
      },
    },
  ],
};
