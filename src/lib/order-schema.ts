import { z } from "zod";

/** What the cart sends to start a payment: product ids and quantities only, never prices. */
export const checkoutInputSchema = z.object({
  items: z
    .array(z.object({ id: z.string().min(1).max(100), qty: z.number().int().min(1).max(99) }))
    .min(1, "السلة فارغة")
    .max(50),
  origin: z.string().max(300),
});
