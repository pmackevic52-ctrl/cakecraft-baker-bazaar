import { describe, expect, it } from "vitest";

import { initialState, reducer, type AppState, type CakeSpec } from "@/lib/orders";

const spec: CakeSpec = {
  type: "bento",
  size: "450 г",
  flavors: ["vanilla"],
  texture: "airy",
  color: "cream",
  styles: ["Минимализм"],
  inscription: "",
  deadline: "2027-01-10",
};

function verified(state: AppState): AppState {
  let s = reducer(state, { type: "setDoc", doc: "registration", fileName: "ip.pdf" });
  s = reducer(s, { type: "setDoc", doc: "medical", fileName: "med.pdf" });
  return reducer(s, { type: "submitVerification" });
}

describe("order rules", () => {
  it("publishing adds the dessert to the feed as 'Готов к заказу'", () => {
    const s = reducer(initialState, { type: "publish", spec });
    expect(s.orders).toHaveLength(initialState.orders.length + 1);
    expect(s.orders[0]).toMatchObject({ status: "open", deal: null, mine: true, spec });
  });

  it("taking an order moves it into discussion with the price and first message", () => {
    const s = reducer(verified(initialState), {
      type: "take", orderId: "o1", price: 85, message: "Сделаю!", time: "10:00",
    });
    const order = s.orders.find((o) => o.id === "o1");
    expect(order?.status).toBe("discussion");
    expect(order?.deal).toMatchObject({ price: 85, verified: true });
    expect(order?.deal?.messages[0]).toMatchObject({ author: "chef", text: "Сделаю!" });
  });

  it("an unverified chef cannot take an order", () => {
    const s = reducer(initialState, { type: "take", orderId: "o1", price: 85, message: "", time: "10:00" });
    expect(s.orders.find((o) => o.id === "o1")?.status).toBe("open");
  });

  it("verification needs both documents", () => {
    const one = reducer(initialState, { type: "setDoc", doc: "registration", fileName: "ip.pdf" });
    expect(reducer(one, { type: "submitVerification" }).chef.verified).toBe(false);
    expect(verified(initialState).chef.verified).toBe(true);
  });

  it("confirming a deal changes the status to 'В работе'", () => {
    const s = reducer(initialState, { type: "confirm", orderId: "o3" });
    expect(s.orders.find((o) => o.id === "o3")?.status).toBe("in_work");
  });

  it("cancelling a deal clears the chef and returns the order to the feed", () => {
    const s = reducer(initialState, { type: "cancel", orderId: "o3" });
    const order = s.orders.find((o) => o.id === "o3");
    expect(order?.status).toBe("open");
    expect(order?.deal).toBeNull();
  });
});
