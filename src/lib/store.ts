// Store-wide settings.
export const STORE = {
  name: "VOIDMARKET",
  tagline: "Prepaid cards, Python tools and TikTok top-ups",
  description: "A store for prepaid Visa and Mastercard cards, ready-made Python tools and TikTok top-ups.",
  currency: "$",
} as const;

export function formatPrice(price: number): string {
  return `${STORE.currency}${price.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

/** CryptoDAX refuses invoices under this amount, so an order below it cannot be paid. */
export const MIN_ORDER_USD = 10;

export function meetsMinimumOrder(total: number): boolean {
  return Math.round(total * 100) >= MIN_ORDER_USD * 100;
}

/** Rounds a money amount to whole cents, so sums of prices never carry float noise. */
export function toCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}
