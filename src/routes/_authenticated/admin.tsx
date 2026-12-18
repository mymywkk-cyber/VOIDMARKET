import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileDown, KeyRound, LogOut, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ProductArt } from "@/components/ProductArt";
import { supabase } from "@/integrations/supabase/client";
import { parseFeatures, productInputSchema } from "@/lib/product-schema";
import { CATEGORIES, categoryName, isCategoryId, type CategoryId, type Product } from "@/lib/products";
import { addCodesSchema, fileStorageKey, MAX_FILE_BYTES, parseCodeLines, unitsMissing } from "@/lib/delivery-schema";
import {
  addCodes,
  deleteCode,
  listCodes,
  listFiles,
  removeProductFile,
  saveProductFile,
} from "@/lib/delivery.functions";
import { listOrders } from "@/lib/orders.functions";
import { deleteProduct, saveProduct } from "@/lib/products.functions";
import { productsQueryOptions } from "@/lib/products-query";
import { formatPrice, STORE } from "@/lib/store";

const title = `إدارة المنتجات | ${STORE.name}`;

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: "إضافة وتعديل وحذف منتجات المتجر." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: title },
      { property: "og:description", content: "إضافة وتعديل وحذف منتجات المتجر." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

interface FormState {
  id?: string;
  category: CategoryId;
  name: string;
  price: string;
  short: string;
  description: string;
  features: string;
  badge: string;
  artLabel: string;
  artValue: string;
  artVariant: number;
}

const EMPTY: FormState = {
  category: "cards",
  name: "",
  price: "",
  short: "",
  description: "",
  features: "",
  badge: "",
  artLabel: "VISA",
  artValue: "",
  artVariant: 1,
};

function toForm(p: Product): FormState {
  return {
    id: p.id,
    category: p.category,
    name: p.name,
    price: String(p.price),
    short: p.short,
    description: p.description,
    features: p.features.join("\n"),
    badge: p.badge ?? "",
    artLabel: p.artLabel,
    artValue: p.artValue,
    artVariant: p.artVariant,
  };
}

/** What the owner stocks for each section, and how the admin page words it. */
const STOCK_WORDS: Record<CategoryId, { add: string; title: string; none: string; one: string; hint: string; sample: string }> = {
  cards: {
    add: "إضافة بطاقات",
    title: "بطاقات التسليم",
    none: "ماكو بطاقات جاهزة — ما ينباع",
    one: "بطاقة",
    hint: "اكتب بالسطر كل شي يحتاجه الزبون (الرقم، التاريخ، الرمز). كل سطر ينباع لزبون واحد مرة وحدة ويطلعله بعد الدفع.",
    sample: "4111 1111 1111 1111 | 12/28 | 123",
  },
  tiktok: {
    add: "إضافة حسابات",
    title: "حسابات تيك توك",
    none: "ماكو حسابات جاهزة — ما ينباع",
    one: "حساب",
    hint: "اكتب بالسطر بيانات الحساب كاملة (اليوزر أو الإيميل وكلمة السر). كل سطر ينباع لزبون واحد مرة وحدة ويطلعله بعد الدفع.",
    sample: "username | password | email",
  },
  tools: {
    add: "رفع ملف الأداة",
    title: "ملف الأداة",
    none: "ماكو ملف مرفوع — ما ينباع",
    one: "نسخة",
    hint: "",
    sample: "",
  },
};

function fileSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground";

function AdminPage() {
  const { userId, userEmail } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const role = useQuery({
    queryKey: ["is-admin", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">إدارة المنتجات</h1>
          <p dir="ltr" className="truncate text-right text-sm text-muted-foreground">
            {userEmail}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void signOut()}>
          <LogOut className="size-4" />
          خروج
        </Button>
      </div>

      {role.isPending ? (
        <p className="mt-8 text-sm text-muted-foreground">جاري التحميل…</p>
      ) : role.data ? (
        <>
          <ProductManager />
          <OrdersList />
        </>
      ) : (
        <div className="mt-8 rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">هذا الحساب ما عنده صلاحية الإدارة</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            صفحة الإدارة تفتح بس لإيميل صاحب المتجر. اطلع وادخل بالإيميل الصحيح.
          </p>
        </div>
      )}
    </div>
  );
}

function ProductManager() {
  const queryClient = useQueryClient();
  const products = useQuery(productsQueryOptions());
  const save = useServerFn(saveProduct);
  const remove = useServerFn(deleteProduct);
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState("");
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [stockFor, setStockFor] = useState<Product | null>(null);
  const fetchCodes = useServerFn(listCodes);
  const codes = useQuery({ queryKey: ["admin-codes"], queryFn: () => fetchCodes() });
  const stockOf = (id: string) => (codes.data ?? []).filter((c) => c.productId === id).length;
  const fetchFiles = useServerFn(listFiles);
  const files = useQuery({ queryKey: ["admin-files"], queryFn: () => fetchFiles() });
  const fileOf = (id: string) => (files.data ?? []).find((f) => f.productId === id) ?? null;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["products"] });

  const saveMutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await refresh();
      setForm(null);
      toast.success("انحفظ المنتج");
    },
    onError: (e) => setFormError(e instanceof Error ? e.message : "ما انحفظ المنتج"),
  });

  const deleteMutation = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await refresh();
      await queryClient.invalidateQueries({ queryKey: ["admin-codes"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-files"] });
      setToDelete(null);
      toast.success("انحذف المنتج");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "ما انحذف المنتج"),
  });

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setFormError("");
    const parsed = productInputSchema.safeParse({
      ...(form.id ? { id: form.id } : {}),
      category: form.category,
      name: form.name,
      short: form.short,
      description: form.description,
      price: form.price.trim() === "" ? Number.NaN : Number(form.price),
      features: parseFeatures(form.features),
      artLabel: form.artLabel,
      artValue: form.artValue,
      artVariant: form.artVariant,
      badge: form.badge,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "تأكد من البيانات");
      return;
    }
    saveMutation.mutate({ data: parsed.data });
  }

  return (
    <div className="mt-6">
      <Button
        onClick={() => {
          setFormError("");
          setForm(EMPTY);
        }}
      >
        <Plus className="size-4" />
        إضافة منتج
      </Button>

      {products.isPending ? (
        <p className="mt-6 text-sm text-muted-foreground">جاري تحميل المنتجات…</p>
      ) : products.isError ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          تعذّر تحميل المنتجات. حدّث الصفحة وجرّب مرة ثانية.
        </p>
      ) : products.data.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">ماكو منتجات بعد. اضغط "إضافة منتج".</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {products.data.map((p) => (
            <li
              key={p.id}
              className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-3"
            >
              <div className="w-[4.5rem] shrink-0">
                <ProductArt product={p} />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="truncate text-xs text-muted-foreground">{categoryName(p.category)}</p>
                <p className="text-sm font-semibold text-primary">{formatPrice(p.price)}</p>
                {codes.data && files.data ? (
                  fileOf(p.id) ? (
                    <p className="truncate text-xs text-muted-foreground">الملف: {fileOf(p.id)?.name}</p>
                  ) : (
                    <p
                      className={
                        stockOf(p.id) === 0 ? "text-xs font-semibold text-destructive" : "text-xs text-muted-foreground"
                      }
                    >
                      {stockOf(p.id) === 0 ? STOCK_WORDS[p.category].none : `جاهز للبيع: ${stockOf(p.id)}`}
                    </p>
                  )
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label={`تعديل ${p.name}`}
                  onClick={() => {
                    setFormError("");
                    setForm(toForm(p));
                  }}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label={`حذف ${p.name}`}
                  onClick={() => setToDelete(p)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
              <Button variant="secondary" size="sm" className="col-span-3" onClick={() => setStockFor(p)}>
                {p.category === "tools" ? (
                  <Upload className="size-4 text-primary" />
                ) : (
                  <KeyRound className="size-4 text-primary" />
                )}
                {STOCK_WORDS[p.category].add}
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={form !== null} onOpenChange={(open) => (open ? null : setForm(null))}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form?.id ? "تعديل منتج" : "إضافة منتج"}</DialogTitle>
          </DialogHeader>
          {form ? (
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="p-name">اسم المنتج</Label>
                <Input id="p-name" value={form.name} onChange={(e) => set("name", e.target.value)} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="p-category">القسم</Label>
                  <select
                    id="p-category"
                    className={selectClass}
                    value={form.category}
                    onChange={(e) => set("category", isCategoryId(e.target.value) ? e.target.value : "cards")}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="p-price">السعر ({STORE.currency})</Label>
                  <Input
                    id="p-price"
                    dir="ltr"
                    inputMode="decimal"
                    value={form.price}
                    onChange={(e) => set("price", e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-short">وصف قصير</Label>
                <Input id="p-short" value={form.short} onChange={(e) => set("short", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-description">الوصف الكامل</Label>
                <Textarea
                  id="p-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-features">المميزات (كل ميزة بسطر)</Label>
                <Textarea
                  id="p-features"
                  rows={3}
                  value={form.features}
                  onChange={(e) => set("features", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-badge">شارة (اختياري، مثل: جديد)</Label>
                <Input id="p-badge" value={form.badge} onChange={(e) => set("badge", e.target.value)} />
              </div>
              <fieldset className="space-y-3 rounded-xl border border-border p-3">
                <legend className="px-1 text-sm text-muted-foreground">صورة المنتج</legend>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="p-art-label">
                      {form.category === "cards" ? "نوع البطاقة" : form.category === "tiktok" ? "العنوان على الصورة" : "اسم الملف"}
                    </Label>
                    {form.category === "cards" ? (
                      <select
                        id="p-art-label"
                        className={selectClass}
                        value={form.artLabel === "Mastercard" ? "Mastercard" : "VISA"}
                        onChange={(e) => set("artLabel", e.target.value)}
                      >
                        <option value="VISA">Visa</option>
                        <option value="Mastercard">Mastercard</option>
                      </select>
                    ) : (
                      <Input
                        id="p-art-label"
                        dir="ltr"
                        placeholder={form.category === "tiktok" ? "TikTok" : "tool.py"}
                        value={form.artLabel}
                        onChange={(e) => set("artLabel", e.target.value)}
                      />
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="p-art-value">
                      {form.category === "cards" ? "الرصيد على البطاقة" : form.category === "tiktok" ? "كمية الشحن" : "سطر الكود"}
                    </Label>
                    <Input
                      id="p-art-value"
                      dir="ltr"
                      placeholder={form.category === "cards" ? "$10" : form.category === "tiktok" ? "1000 coins" : "run()"}
                      value={form.artValue}
                      onChange={(e) => set("artValue", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="p-art-variant">اللون</Label>
                    <select
                      id="p-art-variant"
                      className={selectClass}
                      value={form.artVariant}
                      onChange={(e) => set("artVariant", Number(e.target.value))}
                    >
                      <option value={1}>برتقالي</option>
                      <option value={2}>أخضر</option>
                      <option value={3}>وردي</option>
                      <option value={4}>أزرق</option>
                    </select>
                  </div>
                </div>
              </fieldset>
              {formError ? (
                <p role="alert" className="text-sm text-destructive">
                  {formError}
                </p>
              ) : null}
              <div className="flex gap-2">
                <Button type="submit" disabled={saveMutation.isPending}>
                  حفظ
                </Button>
                <Button type="button" variant="secondary" onClick={() => setForm(null)}>
                  إلغاء
                </Button>
              </div>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={stockFor !== null} onOpenChange={(open) => (open ? null : setStockFor(null))}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {stockFor ? STOCK_WORDS[stockFor.category].title : ""} — {stockFor?.name}
            </DialogTitle>
          </DialogHeader>
          {stockFor?.category === "tools" ? (
            <FileEditor key={stockFor.id} productId={stockFor.id} file={fileOf(stockFor.id)} />
          ) : stockFor ? (
            <StockEditor
              key={stockFor.id}
              productId={stockFor.id}
              kind={stockFor.category}
              codes={(codes.data ?? []).filter((c) => c.productId === stockFor.id)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => (open ? null : setToDelete(null))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف المنتج؟</AlertDialogTitle>
            <AlertDialogDescription>
              راح ينحذف "{toDelete?.name}" من المتجر نهائياً.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (toDelete) deleteMutation.mutate({ data: { id: toDelete.id } });
              }}
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const ORDER_STATUS: Record<string, string> = {
  paid: "مدفوع",
  pending: "بانتظار الدفع",
  expired: "منتهي",
};

function OrdersList() {
  const fetchOrders = useServerFn(listOrders);
  const orders = useQuery({ queryKey: ["admin-orders"], queryFn: () => fetchOrders() });

  return (
    <section className="mt-12">
      <h2 className="text-xl font-bold">الطلبات</h2>
      {orders.isPending ? (
        <p className="mt-4 text-sm text-muted-foreground">جاري تحميل الطلبات…</p>
      ) : orders.isError ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          تعذّر تحميل الطلبات. حدّث الصفحة وجرّب مرة ثانية.
        </p>
      ) : orders.data.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">ماكو طلبات بعد.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {orders.data.map((o) => (
            <li key={o.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={
                    o.status === "paid"
                      ? "rounded-full bg-whatsapp px-3 py-0.5 text-xs font-semibold text-whatsapp-foreground"
                      : "rounded-full bg-secondary px-3 py-0.5 text-xs font-semibold text-secondary-foreground"
                  }
                >
                  {ORDER_STATUS[o.status] ?? o.status}
                  {o.sandbox ? " (تجريبي)" : ""}
                </span>
                <span className="font-display font-bold text-primary">{formatPrice(o.total)}</span>
              </div>
              <ul className="mt-3 space-y-2 text-sm">
                {o.items.map((i) => (
                  <li key={i.id}>
                    {i.name} × {i.qty}
                    {o.status === "paid" && unitsMissing(i) > 0 ? (
                      <span className="ms-2 text-xs font-semibold text-destructive">
                        ناقص {unitsMissing(i)} — أضف مخزون لهذا المنتج حتى يوصل للزبون
                      </span>
                    ) : null}
                    {i.file ? (
                      <span dir="ltr" className="mt-1 block truncate text-left font-mono text-xs text-muted-foreground">
                        {i.file.name}
                      </span>
                    ) : null}
                    {i.codes.map((code, n) => (
                      <span
                        key={`${i.id}-${n}`}
                        dir="ltr"
                        className="mt-1 block break-all text-left font-mono text-xs text-muted-foreground"
                      >
                        {code}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
              <p dir="ltr" className="mt-1 text-right font-mono text-xs text-muted-foreground">
                #{o.id.slice(0, 8)} · {new Date(o.createdAt).toLocaleString("en-GB")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FileEditor({
  productId,
  file,
}: {
  productId: string;
  file: { name: string; size: number } | null;
}) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveProductFile);
  const remove = useServerFn(removeProductFile);
  const [error, setError] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-files"] });

  const uploadMutation = useMutation({
    mutationFn: async (picked: File) => {
      if (picked.size === 0) throw new Error("الملف فارغ");
      if (picked.size > MAX_FILE_BYTES) throw new Error("حجم الملف أكبر من 50 ميغا");
      const path = fileStorageKey(productId, picked.name, crypto.randomUUID());
      const { error: uploadError } = await supabase.storage
        .from("product-files")
        .upload(path, picked, { contentType: picked.type || "application/octet-stream" });
      if (uploadError) {
        console.error("file upload failed", uploadError);
        throw new Error("ما انرفع الملف. تأكد إنك داخل بحساب الإدارة وجرّب مرة ثانية.");
      }
      return save({ data: { productId, path, name: picked.name.slice(0, 200), size: picked.size } });
    },
    onSuccess: async () => {
      await refresh();
      toast.success("انرفع الملف");
    },
    onError: (e) => setError(e instanceof Error ? e.message : "ما انرفع الملف"),
  });
  const removeMutation = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await refresh();
      toast.success("انحذف الملف");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "ما انحذف الملف"),
  });

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold">الملف الحالي</h3>
        {file ? (
          <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border p-2">
            <FileDown className="size-4 shrink-0 text-primary" />
            <span dir="ltr" className="min-w-0 truncate text-left font-mono text-xs">
              {file.name} · {fileSize(file.size)}
            </span>
            <Button
              variant="secondary"
              size="icon"
              className="shrink-0"
              aria-label="حذف الملف"
              disabled={removeMutation.isPending}
              onClick={() => removeMutation.mutate({ data: { productId } })}
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">ماكو ملف مرفوع. الزبون ما يكدر يشتري هاي الأداة.</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="tool-file">{file ? "بدّل الملف" : "ارفع ملف الأداة"}</Label>
        <Input
          id="tool-file"
          type="file"
          disabled={uploadMutation.isPending}
          onChange={(e) => {
            const picked = e.target.files?.[0];
            e.target.value = "";
            if (!picked) return;
            setError("");
            uploadMutation.mutate(picked);
          }}
        />
        <p className="text-xs leading-relaxed text-muted-foreground">
          {uploadMutation.isPending
            ? "جاري الرفع…"
            : "ملف واحد (zip أو py أو أي نوع) لحد 50 ميغا. كل زبون يدفع يطلعله زر تحميل لهذا الملف بصفحة طلبه."}
        </p>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function StockEditor({
  productId,
  kind,
  codes,
}: {
  productId: string;
  kind: CategoryId;
  codes: { id: string; content: string }[];
}) {
  const words = STOCK_WORDS[kind];
  const queryClient = useQueryClient();
  const add = useServerFn(addCodes);
  const remove = useServerFn(deleteCode);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-codes"] });

  const addMutation = useMutation({
    mutationFn: add,
    onSuccess: async ({ added }) => {
      await refresh();
      setText("");
      toast.success(`انضاف ${added} ${words.one}`);
    },
    onError: (e) => setError(e instanceof Error ? e.message : "ما انحفظت البطاقات"),
  });
  const removeMutation = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await refresh();
      toast.success("انحذفت البطاقة");
    },
    onError: async (e) => {
      await refresh();
      toast.error(e instanceof Error ? e.message : "ما انحذفت البطاقة");
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = addCodesSchema.safeParse({ productId, codes: parseCodeLines(text) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "تأكد من البيانات");
      return;
    }
    addMutation.mutate({ data: parsed.data });
  }

  return (
    <div className="space-y-5">
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="stock-codes">{words.add} (كل {words.one} بسطر)</Label>
          <Textarea
            id="stock-codes"
            dir="ltr"
            rows={5}
            className="font-mono text-sm"
            placeholder={words.sample}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <p className="text-xs leading-relaxed text-muted-foreground">{words.hint}</p>
          <Label htmlFor="stock-file">أو ارفع ملف نصي (txt) كل سطر بيه {words.one}</Label>
          <Input
            id="stock-file"
            type="file"
            accept=".txt,.csv,text/plain"
            onChange={(e) => {
              const picked = e.target.files?.[0];
              e.target.value = "";
              if (!picked) return;
              setError("");
              if (picked.size > 1024 * 1024) {
                setError("الملف النصي أكبر من 1 ميغا");
                return;
              }
              void picked.text().then((content) => setText((prev) => (prev.trim() ? `${prev.trim()}\n${content}` : content)));
            }}
          />
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={addMutation.isPending}>
          <Plus className="size-4" />
          إضافة
        </Button>
      </form>

      <div>
        <h3 className="text-sm font-semibold">جاهز للبيع ({codes.length})</h3>
        {codes.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">ماكو شي جاهز. الزبون ما يكدر يشتري هذا المنتج.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {codes.map((c) => (
              <li
                key={c.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border p-2"
              >
                <span dir="ltr" className="min-w-0 break-all text-left font-mono text-xs">
                  {c.content}
                </span>
                <Button
                  variant="secondary"
                  size="icon"
                  className="shrink-0"
                  aria-label="حذف السطر"
                  disabled={removeMutation.isPending}
                  onClick={() => removeMutation.mutate({ data: { id: c.id } })}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
