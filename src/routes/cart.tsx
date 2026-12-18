import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductArt } from "@/components/ProductArt";
import { useCart } from "@/lib/cart";
import { useSession } from "@/lib/use-session";
import { useLang } from "@/lib/i18n";
import { checkoutInputSchema } from "@/lib/order-schema";
import { startCheckout } from "@/lib/orders.functions";
import { formatPrice, meetsMinimumOrder, MIN_ORDER_USD, STORE } from "@/lib/store";

const title = `Shopping cart | ${STORE.name}`;
const description = "Review the products you picked and confirm your order.";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { lines, total, setQty, clear } = useCart();
  const { t, lp } = useLang();
  const [payError, setPayError] = useState("");
  const session = useSession();
  const checkout = useServerFn(startCheckout);
  const pay = useMutation({
    mutationFn: checkout,
    onSuccess: ({ paymentUrl }) => {
      window.location.assign(paymentUrl);
    },
    onError: (e) => setPayError(e instanceof Error ? e.message : t("cart.payFail")),
  });

  function onPay() {
    setPayError("");
    if (!session.signedIn) {
      setPayError(t("cart.loginFirst"));
      return;
    }
    const parsed = checkoutInputSchema.safeParse({
      items: lines.map((l) => ({ id: l.product.id, qty: l.qty })),
      origin: window.location.origin,
    });
    if (!parsed.success) {
      setPayError(parsed.error.issues[0]?.message ?? t("cart.checkData"));
      return;
    }
    pay.mutate({ data: parsed.data });
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-secondary text-primary">
          <ShoppingCart className="size-7" />
        </span>
        <h1 className="mt-5 text-2xl font-bold">{t("cart.empty")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("cart.emptyD")}</p>
        <Button asChild className="mt-6">
          <Link to="/products">{t("home.browse")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-bold">{t("cart.title")}</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <ul className="space-y-3">
          {lines.map(({ product: raw, qty }) => {
            const product = lp(raw);
            return (
            <li
              key={product.id}
              className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 rounded-2xl border border-border bg-card p-3 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center"
            >
              <Link to="/products/$id" params={{ id: product.id }}>
                <ProductArt product={product} />
              </Link>
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold">{product.name}</h2>
                <p className="mt-1 text-sm text-primary">{formatPrice(product.price)}</p>
              </div>
              <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1">
                <div className="flex items-center rounded-full border border-border">
                  <button
                    type="button"
                    aria-label={t("cart.inc")}
                    onClick={() => setQty(product.id, qty + 1)}
                    className="grid size-8 place-items-center"
                  >
                    <Plus className="size-4" />
                  </button>
                  <span className="w-8 text-center font-mono text-sm" aria-label={t("cart.qty")}>
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label={t("cart.dec")}
                    onClick={() => setQty(product.id, qty - 1)}
                    className="grid size-8 place-items-center"
                  >
                    <Minus className="size-4" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label={t("cart.remove", { name: product.name })}
                  onClick={() => setQty(product.id, 0)}
                  className="grid size-8 place-items-center rounded-full text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
            );
          })}
        </ul>

        <aside className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">{t("cart.summary")}</h2>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-muted-foreground">{t("cart.total")}</span>
            <span className="font-display text-2xl font-bold text-primary" data-testid="cart-total">
              {formatPrice(total)}
            </span>
          </div>
          {meetsMinimumOrder(total) ? null : (
            <p className="mt-3 rounded-lg bg-secondary p-3 text-sm text-muted-foreground">
              {t("cart.min", { min: formatPrice(MIN_ORDER_USD) })}
            </p>
          )}
          {payError ? (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {payError}
            </p>
          ) : null}
          {session.loading || session.signedIn ? (
            <Button
              size="lg"
              className="mt-4 w-full"
              disabled={session.loading || pay.isPending || pay.isSuccess || !meetsMinimumOrder(total)}
              onClick={onPay}
            >
              {pay.isPending || pay.isSuccess ? t("cart.redirect") : t("cart.pay")}
            </Button>
          ) : (
            <>
              <Button asChild size="lg" className="mt-4 w-full">
                <Link to="/auth" search={{ redirect: "/cart" }}>
                  {t("cart.login")}
                </Link>
              </Button>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {t("cart.loginNote")}
              </p>
            </>
          )}
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {t("cart.note")}
          </p>
          <button
            type="button"
            onClick={clear}
            className="mt-4 text-sm text-muted-foreground hover:text-destructive"
          >
            {t("cart.clear")}
          </button>
        </aside>
      </div>
    </div>
  );
}
