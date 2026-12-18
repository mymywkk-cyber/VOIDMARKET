import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { addCodesSchema, productFileSchema } from "./delivery-schema";

const FILES_BUCKET = "product-files";

// All three run as the signed-in caller; row-level security only lets admins through.

/** Cards that are in stock (not handed to any order yet). */
export const listCodes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("product_codes")
      .select("id, product_id, content")
      .is("order_id", null)
      .order("created_at")
      .order("id")
      .limit(1000);
    if (error) {
      console.error("codes read failed", error);
      throw new Error("تعذّر تحميل البطاقات");
    }
    return data.map((c) => ({ id: c.id, productId: c.product_id, content: c.content }));
  });

export const addCodes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => addCodesSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: saved, error } = await context.supabase
      .from("product_codes")
      .insert(data.codes.map((content) => ({ product_id: data.productId, content })))
      .select("id");
    if (error || !saved || saved.length === 0) {
      if (error) console.error("codes insert failed", error);
      throw new Error("ما انحفظت البطاقات. تأكد إنك داخل بحساب الإدارة.");
    }
    return { added: saved.length };
  });

export const deleteCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: removed, error } = await context.supabase
      .from("product_codes")
      .delete()
      .eq("id", data.id)
      .is("order_id", null)
      .select("id");
    if (error || !removed || removed.length === 0) {
      if (error) console.error("code delete failed", error);
      throw new Error("ما انحذفت البطاقة. يمكن انباعت قبل شوية.");
    }
    return { id: data.id };
  });

/** The downloadable file attached to each product, if any. */
export const listFiles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("product_files")
      .select("product_id, name, size_bytes")
      .order("product_id")
      .limit(1000);
    if (error) {
      console.error("files read failed", error);
      throw new Error("تعذّر تحميل الملفات");
    }
    return data.map((f) => ({ productId: f.product_id, name: f.name, size: Number(f.size_bytes) }));
  });

/** Records a file the admin just uploaded as the product's download, replacing the previous one. */
export const saveProductFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => productFileSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: old } = await context.supabase
      .from("product_files")
      .select("path")
      .eq("product_id", data.productId)
      .maybeSingle();
    const { data: saved, error } = await context.supabase
      .from("product_files")
      .upsert({ product_id: data.productId, path: data.path, name: data.name, size_bytes: data.size })
      .select("product_id");
    if (error || !saved || saved.length === 0) {
      if (error) console.error("file save failed", error);
      throw new Error("ما انحفظ الملف. تأكد إنك داخل بحساب الإدارة.");
    }
    if (old && old.path !== data.path) {
      const { error: oldError } = await context.supabase.storage.from(FILES_BUCKET).remove([old.path]);
      if (oldError) console.error("old file remove failed", oldError);
    }
    return { name: data.name };
  });

export const removeProductFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ productId: z.string().min(1).max(100) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: removed, error } = await context.supabase
      .from("product_files")
      .delete()
      .eq("product_id", data.productId)
      .select("path");
    if (error || !removed || removed.length === 0) {
      if (error) console.error("file delete failed", error);
      throw new Error("ما انحذف الملف. تأكد إنك داخل بحساب الإدارة.");
    }
    const { error: objectError } = await context.supabase.storage
      .from(FILES_BUCKET)
      .remove(removed.map((r) => r.path));
    if (objectError) console.error("file object remove failed", objectError);
    return { productId: data.productId };
  });
