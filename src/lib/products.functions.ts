import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { productInputSchema } from "./product-schema";
import { fetchProducts } from "./products.server";

export const getProducts = createServerFn({ method: "GET" }).handler(async () => fetchProducts());

// Writes run as the signed-in caller; row-level security only lets admins through.
export const saveProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => productInputSchema.parse(d))
  .handler(async ({ data, context }) => {
    const row = {
      category: data.category,
      name: data.name,
      short: data.short,
      description: data.description,
      price_usd: data.price,
      features: data.features,
      art_label: data.artLabel,
      art_value: data.artValue,
      art_variant: data.artVariant,
      badge: data.badge || null,
    };
    const query = data.id
      ? context.supabase.from("products").update(row).eq("id", data.id).select("id")
      : context.supabase
          .from("products")
          .insert({ ...row, sort_order: Math.floor(Date.now() / 1000) })
          .select("id");
    const { data: saved, error } = await query;
    if (error || !saved || saved.length === 0) {
      if (error) console.error("product save failed", error);
      throw new Error("ما انحفظ المنتج. تأكد إنك داخل بحساب الإدارة.");
    }
    return { id: saved[0]?.id ?? "" };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(100) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: file } = await context.supabase
      .from("product_files")
      .select("path")
      .eq("product_id", data.id)
      .maybeSingle();
    const { data: removed, error } = await context.supabase
      .from("products")
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error || !removed || removed.length === 0) {
      if (error) console.error("product delete failed", error);
      throw new Error("ما انحذف المنتج. تأكد إنك داخل بحساب الإدارة.");
    }
    // Cards still in stock for a removed product can never be sold; delivered ones stay with their orders.
    const { error: codesError } = await context.supabase
      .from("product_codes")
      .delete()
      .eq("product_id", data.id)
      .is("order_id", null);
    if (codesError) console.error("leftover codes delete failed", codesError);
    // The file row goes with the product; the stored file itself has to be removed here.
    if (file) {
      const { error: fileError } = await context.supabase.storage.from("product-files").remove([file.path]);
      if (fileError) console.error("product file remove failed", fileError);
    }
    return { id: data.id };
  });
