import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { isCategoryId, type Product } from "./products";

type Row = Database["public"]["Tables"]["products"]["Row"];

export function rowToProduct(r: Row): Product {
  const variant = r.art_variant === 2 ? 2 : r.art_variant === 3 ? 3 : r.art_variant === 4 ? 4 : 1;
  const product: Product = {
    id: r.id,
    category: isCategoryId(r.category) ? r.category : "cards",
    name: r.name,
    short: r.short,
    description: r.description,
    price: Number(r.price_usd),
    features: r.features,
    artLabel: r.art_label,
    artValue: r.art_value,
    artVariant: variant,
  };
  if (r.badge) product.badge = r.badge;
  return product;
}

/** Public catalog read with the publishable key; RLS lets visitors read products. */
export async function fetchProducts(): Promise<Product[]> {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const client = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const { data, error } = await client
    .from("products")
    .select("*")
    .order("sort_order")
    .order("created_at")
    .order("id");
  if (error) {
    console.error("products read failed", error);
    throw new Error("تعذّر تحميل المنتجات");
  }
  return data.map(rowToProduct);
}
