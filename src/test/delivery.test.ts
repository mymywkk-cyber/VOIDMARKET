import { describe, expect, it } from "vitest";
import {
  addCodesSchema,
  fileStorageKey,
  MAX_FILE_BYTES,
  parseCodeLines,
  productFileSchema,
  unitsMissing,
} from "@/lib/delivery-schema";

describe("delivery cards", () => {
  it("reads one card per line, dropping blank lines and repeats", () => {
    expect(parseCodeLines("4111 1111 | 12/28 | 123\n\n  5500 0000 | 01/29 | 456 \n4111 1111 | 12/28 | 123")).toEqual([
      "4111 1111 | 12/28 | 123",
      "5500 0000 | 01/29 | 456",
    ]);
  });

  it("needs at least one card to add stock", () => {
    expect(addCodesSchema.safeParse({ productId: "visa-10", codes: [] }).success).toBe(false);
    expect(addCodesSchema.safeParse({ productId: "visa-10", codes: ["4111"] }).success).toBe(true);
  });
});

describe("product files", () => {
  it("a tool with an uploaded file never waits for stock; cards and accounts need one line per unit", () => {
    expect(unitsMissing({ qty: 3, codes: [], file: { name: "bot.zip", url: null } })).toBe(0);
    expect(unitsMissing({ qty: 3, codes: ["a"], file: null })).toBe(2);
    expect(unitsMissing({ qty: 1, codes: ["a"], file: null })).toBe(0);
  });

  it("keeps the upload in the product's own folder with the original extension", () => {
    expect(fileStorageKey("excel-automation", "أداة اكسل.ZIP", "u1")).toBe("excel-automation/u1.zip");
    expect(fileStorageKey("p1", "README", "u2")).toBe("p1/u2");
  });

  it("refuses files over 50 MB, empty files and paths outside the product's folder", () => {
    const ok = { productId: "p1", path: "p1/u1.zip", name: "tool.zip", size: 1024 };
    expect(productFileSchema.safeParse(ok).success).toBe(true);
    expect(productFileSchema.safeParse({ ...ok, size: MAX_FILE_BYTES + 1 }).success).toBe(false);
    expect(productFileSchema.safeParse({ ...ok, size: 0 }).success).toBe(false);
    expect(productFileSchema.safeParse({ ...ok, path: "p2/u1.zip" }).success).toBe(false);
  });
});
