import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { checkoutInputSchema } from "./order-schema";
import { createOrder, getPublicOrder, parseItems, withCodes } from "./orders.server";

// Only signed-in customers can buy: requireSupabaseAuth rejects calls without a valid session token.
export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => checkoutInputSchema.parse(d))
  .handler(async ({ data }) =>
    createOrder({ ...data, requestHost: getRequestHeader("host") ?? null }),
  );

export const getOrder = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data }) => getPublicOrder(data.id));

// Runs as the signed-in caller; row-level security returns rows only to admins.
export const listOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("orders")
      .select("id, status, items, amount_usd, sandbox, created_at")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(100);
    if (error) {
      console.error("orders read failed", error);
      throw new Error("تعذّر تحميل الطلبات");
    }
    const paidIds = data.filter((o) => o.status === "paid").map((o) => o.id);
    const delivered =
      paidIds.length === 0
        ? { data: [], error: null }
        : await context.supabase
            .from("product_codes")
            .select("order_id, product_id, content")
            .in("order_id", paidIds)
            .order("id")
            .limit(1000);
    if (delivered.error) console.error("delivered codes read failed", delivered.error);
    const codes = delivered.data ?? [];
    const fileRows = await context.supabase.from("product_files").select("product_id, name").limit(1000);
    if (fileRows.error) console.error("product files read failed", fileRows.error);
    const files = new Map((fileRows.data ?? []).map((f) => [f.product_id, { name: f.name, url: null }]));
    return data.map((o) => ({
      id: o.id,
      status: o.status,
      items: withCodes(
        parseItems(o.items),
        codes.filter((c) => c.order_id === o.id),
        files,
      ),
      total: Number(o.amount_usd),
      sandbox: o.sandbox,
      createdAt: o.created_at,
    }));
  });
