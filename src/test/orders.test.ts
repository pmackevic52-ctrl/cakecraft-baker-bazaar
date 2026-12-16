import { describe, expect, it } from "vitest";

import { emptyDraft, specFromDraft, toggleFlavor, type Draft } from "@/lib/orders";

const full: Draft = {
  type: "bento",
  size: "450 г",
  flavors: ["vanilla"],
  texture: "airy",
  color: "cream",
  styles: ["Минимализм"],
  inscription: "  С любовью  ",
  deadline: "2027-01-10",
};

describe("cake constructor rules", () => {
  it("an incomplete dessert cannot be published", () => {
    expect(specFromDraft(emptyDraft)).toBeNull();
    expect(specFromDraft({ ...full, flavors: [] })).toBeNull();
    expect(specFromDraft({ ...full, texture: null })).toBeNull();
    expect(specFromDraft({ ...full, color: null })).toBeNull();
    expect(specFromDraft({ ...full, deadline: "" })).toBeNull();
  });

  it("a complete dessert becomes an order spec", () => {
    expect(specFromDraft(full)).toMatchObject({ type: "bento", size: "450 г", inscription: "С любовью" });
  });

  it("at most two flavors can be combined", () => {
    let flavors = toggleFlavor([], "vanilla");
    flavors = toggleFlavor(flavors, "mango");
    flavors = toggleFlavor(flavors, "snickers");
    expect(flavors).toEqual(["vanilla", "mango"]);
    expect(toggleFlavor(flavors, "vanilla")).toEqual(["mango"]);
  });
});
