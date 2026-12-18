/** What CryptoDAX reports when the store asks it about an invoice. */
export interface GatewayInvoice {
  status: string;
  amount: number;
  currency: string;
  orderId: string;
}

/** Reads the fields the store checks out of an invoice lookup response; null when they are not all there. */
export function parseGatewayInvoice(value: unknown): GatewayInvoice | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  const status = r["status"];
  const currency = r["currency"];
  const orderId = r["order_id"];
  const amount = Number(r["amount"]);
  if (typeof status !== "string" || typeof currency !== "string" || typeof orderId !== "string") return null;
  if (!Number.isFinite(amount)) return null;
  return { status, amount, currency, orderId };
}

/**
 * Decides what an invoice means for a pending order. An order is paid only when the gateway
 * itself says the invoice is paid (or overpaid), in USD, for this order and its full amount.
 */
export function invoiceVerdict(
  order: { id: string; amountUsd: number },
  invoice: GatewayInvoice,
): "paid" | "expired" | "wait" {
  if (invoice.orderId !== order.id.replaceAll("-", "")) return "wait";
  const status = invoice.status.toLowerCase();
  if (status === "expired") return "expired";
  if (status !== "paid" && status !== "overpaid") return "wait";
  if (invoice.currency.toUpperCase() !== "USD") return "wait";
  if (Math.round(invoice.amount * 100) !== Math.round(order.amountUsd * 100)) return "wait";
  return "paid";
}
