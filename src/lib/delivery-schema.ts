import { z } from "zod";

/** One card (or delivery text) per line; blank lines and repeats are dropped. */
export function parseCodeLines(text: string): string[] {
  const seen = new Set<string>();
  for (const line of text.split("\n")) {
    const value = line.trim();
    if (value.length > 0) seen.add(value);
  }
  return [...seen];
}

/** What the admin submits to stock a product with cards to hand out after payment. */
export const addCodesSchema = z.object({
  productId: z.string().min(1).max(100),
  codes: z
    .array(z.string().trim().min(1).max(2000, "السطر طويل جداً"))
    .min(1, "اكتب بطاقة وحدة على الأقل، كل بطاقة بسطر")
    .max(200, "أضف 200 بطاقة كحد أقصى بالمرة الوحدة"),
});

/** Largest file the owner can attach to a product. */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

/** Where an uploaded product file is kept: the product's folder, a unique name, the original extension. */
export function fileStorageKey(productId: string, fileName: string, unique: string): string {
  const ext = /\.[A-Za-z0-9]{1,8}$/.exec(fileName)?.[0] ?? "";
  return `${productId}/${unique}${ext.toLowerCase()}`;
}

/** What the admin records after uploading a product's file. */
export const productFileSchema = z
  .object({
    productId: z.string().min(1).max(100),
    path: z.string().min(1).max(300),
    name: z.string().trim().min(1).max(200),
    size: z.number().int().min(1, "الملف فارغ").max(MAX_FILE_BYTES, "حجم الملف أكبر من 50 ميغا"),
  })
  .refine((v) => v.path.startsWith(`${v.productId}/`), "مسار الملف غير صحيح");

/**
 * Units of an order line the buyer is still waiting for. A product with an uploaded file is a
 * download every buyer gets, so it never waits for stock; anything else needs one card per unit.
 */
export function unitsMissing(item: { qty: number; codes: string[]; file: unknown }): number {
  return item.file ? 0 : Math.max(0, item.qty - item.codes.length);
}
