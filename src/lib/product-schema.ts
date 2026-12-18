import { z } from "zod";

/** What the admin form submits for a product. Price is in US dollars, with cents at most. */
export const productInputSchema = z.object({
  id: z.string().min(1).max(100).optional(),
  category: z.enum(["cards", "tools", "tiktok"]),
  name: z.string().trim().min(1, "اكتب اسم المنتج").max(120),
  short: z.string().trim().max(200),
  description: z.string().trim().max(2000),
  price: z
    .number("اكتب السعر كرقم")
    .min(0, "السعر ما يصير أقل من صفر")
    .max(100_000)
    .refine((p) => Math.round(p * 100) / 100 === p, "السعر يقبل رقمين بعد الفاصلة بس"),
  features: z.array(z.string().trim().min(1).max(120)).max(12),
  artLabel: z.string().trim().max(24),
  artValue: z.string().trim().max(24),
  artVariant: z.number().int().min(1).max(4),
  badge: z.string().trim().max(30),
});

export type ProductInput = z.infer<typeof productInputSchema>;

/** One feature per line; blank lines are dropped. */
export function parseFeatures(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}
