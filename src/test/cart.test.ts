import { describe, expect, it } from "vitest";
import { addItem, cartLines, cartTotal, setItemQty } from "@/lib/cart-utils";
import type { Product } from "@/lib/products";
import { meetsMinimumOrder } from "@/lib/store";

const base = { short: "", description: "", features: [], artLabel: "", artValue: "", artVariant: 1 } as const;
const PRODUCTS: Product[] = [
  { ...base, id: "visa-10", category: "cards", name: "Visa 10", price: 16000, features: [] },
  { ...base, id: "file-organizer", category: "tools", name: "Organizer", price: 12000, features: [] },
];

describe("cart", () => {
  it("adds quantity to an existing line", () => {
    expect(addItem(addItem({}, "visa-10"), "visa-10")).toEqual({ "visa-10": 2 });
  });

  it("removes a line when quantity drops to zero", () => {
    expect(setItemQty({ "visa-10": 1 }, "visa-10", 0)).toEqual({});
  });

  it("totals price times quantity across lines", () => {
    const lines = cartLines({ "visa-10": 2, "file-organizer": 1 }, PRODUCTS);
    expect(cartTotal(lines)).toBe(16000 * 2 + 12000);
  });

  it("ignores products no longer in the catalog", () => {
    expect(cartLines({ gone: 3 }, PRODUCTS)).toEqual([]);
  });
});

describe("minimum order", () => {
  it("lets an order be paid only from 10 dollars up", () => {
    expect(meetsMinimumOrder(9.99)).toBe(false);
    expect(meetsMinimumOrder(10)).toBe(true);
    expect(meetsMinimumOrder(28)).toBe(true);
  });
});
