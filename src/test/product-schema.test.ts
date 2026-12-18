import { describe, expect, it } from "vitest";
import { parseFeatures, productInputSchema } from "@/lib/product-schema";

const valid = {
  category: "cards",
  name: "بطاقة فيزا 10$",
  short: "",
  description: "",
  price: 11,
  features: [],
  artLabel: "VISA",
  artValue: "$10",
  artVariant: 1,
  badge: "",
};

describe("product input", () => {
  it("accepts a product with a name and a whole-number price", () => {
    expect(productInputSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a product without a name", () => {
    expect(productInputSchema.safeParse({ ...valid, name: "  " }).success).toBe(false);
  });

  it("accepts a dollar price with cents", () => {
    expect(productInputSchema.safeParse({ ...valid, price: 10.5 }).success).toBe(true);
  });

  it("rejects a negative price or more than two decimals", () => {
    expect(productInputSchema.safeParse({ ...valid, price: -5 }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...valid, price: 10.555 }).success).toBe(false);
  });

  it("reads one feature per line and drops blank lines", () => {
    expect(parseFeatures("تسليم سريع\n\n  شرح الاستخدام  \n")).toEqual(["تسليم سريع", "شرح الاستخدام"]);
  });
});
