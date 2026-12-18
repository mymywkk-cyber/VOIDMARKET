import type { Product } from "./products";

export type CartItems = Record<string, number>;

export interface CartLine {
  product: Product;
  qty: number;
}

export function addItem(items: CartItems, id: string, qty = 1): CartItems {
  return { ...items, [id]: (items[id] ?? 0) + qty };
}

/** Sets a line's quantity; zero or less removes it. */
export function setItemQty(items: CartItems, id: string, qty: number): CartItems {
  const next = { ...items };
  if (qty <= 0) delete next[id];
  else next[id] = Math.floor(qty);
  return next;
}

/** Resolves stored ids to products, dropping ids no longer in the catalog. */
export function cartLines(items: CartItems, products: Product[]): CartLine[] {
  const lines: CartLine[] = [];
  for (const [id, qty] of Object.entries(items)) {
    const product = products.find((p) => p.id === id);
    if (product && qty > 0) lines.push({ product, qty });
  }
  return lines;
}

export function cartTotal(lines: CartLine[]): number {
  return Math.round(lines.reduce((sum, l) => sum + l.product.price * l.qty, 0) * 100) / 100;
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0);
}
