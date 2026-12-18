import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isPreviewHost, returnOrigin } from "./app-hosts";
import { MIN_ORDER_USD, meetsMinimumOrder } from "./store";
import { unitsMissing } from "./delivery-schema";
import { invoiceVerdict, parseGatewayInvoice, type GatewayInvoice } from "./invoice-check";


export interface OrderItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export interface DeliveredFile {
  name: string;
  /** Temporary download link; null when the reader is not the buyer of a paid order. */
  url: string | null;
}

/** A line of the order plus what is handed over for it: cards, or the product's file to download. */
export interface DeliveredItem extends OrderItem {
  codes: string[];
  file: DeliveredFile | null;
}

export interface PublicOrder {
  id: string;
  status: "pending" | "paid" | "expired";
  items: DeliveredItem[];
  total: number;
  paymentUrl: string | null;
  sandbox: boolean;
}

function merchantKey(): string | null {
  return process.env["CRYPTODAX_API_KEY"] || null;
}

function parseItems(value: unknown): OrderItem[] {
  if (!Array.isArray(value)) return [];
  const items: OrderItem[] = [];
  for (const raw of value) {
    if (raw && typeof raw === "object") {
      const r = raw as Record<string, unknown>;
      const id = r["id"];
      const name = r["name"];
      const price = r["price"];
      const qty = r["qty"];
      if (typeof id === "string" && typeof name === "string" && typeof price === "number" && typeof qty === "number") {
        items.push({ id, name, price, qty });
      }
    }
  }
  return items;
}

function parseInvoiceResponse(text: string): { invoiceId: unknown } {
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object") {
      return { invoiceId: (parsed as Record<string, unknown>)["invoice_id"] };
    }
  } catch {
    // Invalid provider response.
  }
  return { invoiceId: undefined };
}

/** Prices come from the catalog, never from the browser. */
export async function createOrder(input: {
  items: { id: string; qty: number }[];
  origin: string;
  requestHost: string | null;
}): Promise<{ orderId: string; paymentUrl: string }> {
  const key = merchantKey();
  if (!key) throw new Error("الدفع الإلكتروني غير مفعّل بعد.");

  const ids = input.items.map((i) => i.id);
  const { data: products, error } = await supabaseAdmin
    .from("products")
    .select("id, name, price_usd")
    .in("id", ids);
  if (error) {
    console.error("order products read failed", error);
    throw new Error("تعذّر إنشاء الطلب. جرّب مرة ثانية.");
  }

  const items: OrderItem[] = [];
  for (const line of input.items) {
    const product = products.find((p) => p.id === line.id);
    if (!product) throw new Error("واحد من المنتجات بالسلة ما عاد متوفر. حدّث السلة وجرّب مرة ثانية.");
    items.push({ id: product.id, name: product.name, price: Number(product.price_usd), qty: line.qty });
  }

  // A product with an uploaded file is a download every buyer gets, so it never runs out.
  const { data: fileRows, error: filesError } = await supabaseAdmin
    .from("product_files")
    .select("product_id")
    .in("product_id", ids);
  if (filesError) {
    console.error("product files read failed", filesError);
    throw new Error("تعذّر إنشاء الطلب. جرّب مرة ثانية.");
  }
  const withFile = new Set(fileRows.map((f) => f.product_id));

  // Everything else sells only from stock: every unit needs a card the owner has already entered.
  for (const item of items) {
    if (withFile.has(item.id)) continue;
    const { count, error: stockError } = await supabaseAdmin
      .from("product_codes")
      .select("id", { count: "exact", head: true })
      .eq("product_id", item.id)
      .is("order_id", null);
    if (stockError) {
      console.error("stock read failed", stockError);
      throw new Error("تعذّر إنشاء الطلب. جرّب مرة ثانية.");
    }
    const available = count ?? 0;
    if (available < item.qty) {
      throw new Error(
        available === 0
          ? `"${item.name}" غير متوفر حالياً. احذفه من السلة وجرّب مرة ثانية.`
          : `المتوفر من "${item.name}" هو ${available} فقط. قلّل الكمية وجرّب مرة ثانية.`,
      );
    }
  }

  const amount = Math.round(items.reduce((sum, i) => sum + i.price * i.qty, 0) * 100) / 100;
  if (amount <= 0) throw new Error("مجموع الطلب لازم يكون أكثر من صفر.");
  if (!meetsMinimumOrder(amount)) throw new Error(`أقل مبلغ للدفع هو ${MIN_ORDER_USD}$. ضيف منتجات أكثر للسلة.`);

  const origin = returnOrigin(input.origin, input.requestHost);
  const preview = isPreviewHost(new URL(origin).hostname);

  const { data: order, error: insertError } = await supabaseAdmin
    .from("orders")
    .insert({ items: items as never, amount_usd: amount, sandbox: preview })
    .select("id")
    .single();
  if (insertError || !order) {
    console.error("order insert failed", insertError);
    throw new Error("تعذّر إنشاء الطلب. جرّب مرة ثانية.");
  }

  const response = await fetch("https://pay.cryptodax.io/api/v1/invoices", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amount.toFixed(2),
      currency: "USD",
      order_id: order.id.replaceAll("-", ""),
      callback_url: `${origin}/api/public/cryptodax-webhook`,
      success_url: `${origin}/orders/${order.id}`,
      cancel_url: `${origin}/orders/${order.id}`,
      expire_minutes: 60,
    }),
  });
  const text = await response.text();
  const payload = parseInvoiceResponse(text);
  const invoiceId = payload.invoiceId;
  const paymentUrl = typeof invoiceId === "string"
    ? `https://pay.cryptodax.io/invoice/${encodeURIComponent(invoiceId)}`
    : null;
  if (!response.ok || typeof invoiceId !== "string" || !invoiceId || !paymentUrl) {
    console.error(`CryptoDAX invoice failed [${response.status}]: ${text.slice(0, 500)}`);
    await supabaseAdmin.from("orders").update({ status: "expired" }).eq("id", order.id);
    throw new Error("بوابة CryptoDAX رفضت الطلب. تأكد من تفعيل API وصحة رابط الموقع.");
  }

  const { error: updateError } = await supabaseAdmin
    .from("orders")
    .update({ track_id: invoiceId, payment_url: paymentUrl })
    .eq("id", order.id);
  if (updateError) {
    console.error("CryptoDAX invoice reference save failed", updateError);
    throw new Error("تم إنشاء فاتورة الدفع لكن تعذّر حفظ مرجعها. تواصل مع الدعم قبل إعادة المحاولة.");
  }
  return { orderId: order.id, paymentUrl };
}

/**
 * The one place an order becomes paid or expired: asks CryptoDAX itself about the invoice behind
 * the order. The order page and the webhook both call it, so neither the browser nor a webhook
 * body is ever trusted for status or amount.
 */
export async function confirmOrder(orderId: string): Promise<void> {
  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id, status, amount_usd, track_id")
    .eq("id", orderId)
    .maybeSingle();
  if (!order || order.status !== "pending" || !order.track_id) return;

  let invoice: GatewayInvoice | null = null;
  try {
    const response = await fetch(
      `https://pay.cryptodax.io/api/v1/invoices/${encodeURIComponent(order.track_id)}`,
      { headers: { Accept: "application/json" } },
    );
    if (!response.ok) {
      console.error(`CryptoDAX invoice lookup failed [${response.status}]`);
      return;
    }
    invoice = parseGatewayInvoice(await response.json());
  } catch (e) {
    console.error("CryptoDAX invoice lookup failed", e);
    return;
  }
  if (!invoice) return;

  const verdict = invoiceVerdict({ id: order.id, amountUsd: Number(order.amount_usd) }, invoice);
  if (verdict === "expired") {
    await supabaseAdmin.from("orders").update({ status: "expired" }).eq("id", order.id).eq("status", "pending");
    return;
  }
  if (verdict !== "paid") return;

  const { data: updated, error } = await supabaseAdmin
    .from("orders")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", order.id)
    .eq("status", "pending")
    .select("id");
  if (error) {
    console.error("order confirmation failed", error);
    throw new Error("Could not confirm order");
  }
  if (updated && updated.length > 0) await deliverOrder(order.id);
}

/** Webhook entry: finds the order behind an invoice id and checks it with the gateway. */
export async function confirmInvoice(invoiceId: string): Promise<void> {
  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id")
    .eq("track_id", invoiceId)
    .maybeSingle();
  if (order) await confirmOrder(order.id);
}

/** Hands a paid order the cards it still misses; the database function is safe to call again. */
async function deliverOrder(orderId: string): Promise<void> {
  const { error } = await supabaseAdmin.rpc("deliver_order", { _order_id: orderId });
  if (error) console.error("order delivery failed", error);
}

async function readDelivered(orderId: string): Promise<{ product_id: string; content: string }[]> {
  const { data, error } = await supabaseAdmin
    .from("product_codes")
    .select("product_id, content")
    .eq("order_id", orderId)
    .order("delivered_at")
    .order("id");
  if (error) {
    console.error("delivered codes read failed", error);
    return [];
  }
  return data;
}

/** Download links live this long; the order page hands out a fresh one on every load. */
const DOWNLOAD_LINK_SECONDS = 6 * 60 * 60;

/** The files behind an order's products, each with a temporary download link for the buyer. */
async function readFiles(productIds: string[]): Promise<Map<string, DeliveredFile>> {
  const files = new Map<string, DeliveredFile>();
  if (productIds.length === 0) return files;
  const { data, error } = await supabaseAdmin
    .from("product_files")
    .select("product_id, path, name")
    .in("product_id", productIds);
  if (error) {
    console.error("product files read failed", error);
    return files;
  }
  for (const f of data) {
    const signed = await supabaseAdmin.storage
      .from("product-files")
      .createSignedUrl(f.path, DOWNLOAD_LINK_SECONDS, { download: f.name });
    if (signed.error) console.error("download link failed", signed.error);
    files.set(f.product_id, { name: f.name, url: signed.data?.signedUrl ?? null });
  }
  return files;
}

/** Puts each delivered card, and the product's file if it has one, under the order line it belongs to. */
export function withCodes(
  items: OrderItem[],
  codes: { product_id: string; content: string }[],
  files: Map<string, DeliveredFile> = new Map(),
): DeliveredItem[] {
  return items.map((i) => ({
    ...i,
    codes: codes.filter((c) => c.product_id === i.id).map((c) => c.content),
    file: files.get(i.id) ?? null,
  }));
}

/**
 * Order status for the customer who holds the order link, with the purchased cards once it is paid.
 * The unguessable order id in the link is what gives access.
 */
export async function getPublicOrder(orderId: string): Promise<PublicOrder | null> {
  await confirmOrder(orderId);
  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id, status, items, amount_usd, payment_url, sandbox")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return null;
  const items = parseItems(order.items);
  let codes: { product_id: string; content: string }[] = [];
  let files = new Map<string, DeliveredFile>();
  if (order.status === "paid") {
    files = await readFiles(items.map((i) => i.id));
    codes = await readDelivered(order.id);
    if (withCodes(items, codes, files).some((i) => unitsMissing(i) > 0)) {
      // Stock ran out when the payment landed: try again now, the owner may have added cards.
      await deliverOrder(order.id);
      codes = await readDelivered(order.id);
    }
  }
  return {
    id: order.id,
    status: order.status === "paid" ? "paid" : order.status === "expired" ? "expired" : "pending",
    items: withCodes(items, codes, files),
    total: Number(order.amount_usd),
    paymentUrl: order.payment_url,
    sandbox: order.sandbox,
  };
}

export { parseItems };
