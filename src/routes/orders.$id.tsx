import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, CheckCircle2, Clock, Copy, Download, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { unitsMissing } from "@/lib/delivery-schema";
import { useLang } from "@/lib/i18n";
import { getOrder } from "@/lib/orders.functions";
import { formatPrice, STORE } from "@/lib/store";

const title = `Order status | ${STORE.name}`;

export const Route = createFileRoute("/orders/$id")({
  loader: async ({ params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound();
    const order = await getOrder({ data: { id: params.id } });
    if (!order) throw notFound();
    return { order };
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: "Follow the payment status of your order." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: title },
      { property: "og:description", content: "Follow the payment status of your order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  notFoundComponent: OrderNotFound,
  errorComponent: OrderError,
  component: OrderPage,
});

function OrderNotFound() {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">{t("order.nf.t")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("order.nf.d")}</p>
      <Button asChild className="mt-6">
        <Link to="/products">{t("home.browse")}</Link>
      </Button>
    </div>
  );
}

function OrderError({ error }: ErrorComponentProps) {
  const { t } = useLang();
  console.error(error);
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">{t("order.err")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("order.errD")}</p>
    </div>
  );
}

function OrderPage() {
  const { id } = Route.useParams();
  const loaded = Route.useLoaderData();
  const fetchOrder = useServerFn(getOrder);
  const { clear } = useCart();
  const { t, itemName } = useLang();

  // While the payment is pending, ask again every few seconds so the page turns to "paid" by itself.
  const { data } = useQuery({
    queryKey: ["order", id],
    queryFn: () => fetchOrder({ data: { id } }),
    initialData: loaded.order,
    refetchInterval: (q) => {
      const o = q.state.data;
      if (o?.status === "pending") return 8000;
      // Paid but a card is still missing: keep checking until the owner restocks.
      return o?.status === "paid" && o.items.some((i) => unitsMissing(i) > 0) ? 20000 : false;
    },
  });
  const order = data ?? loaded.order;
  const missing = order.items.reduce((sum, i) => sum + unitsMissing(i), 0);
  const shortId = order.id.slice(0, 8);

  useEffect(() => {
    if (order.status === "paid") clear();
  }, [order.status, clear]);

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        {order.status === "paid" ? (
          <>
            <CheckCircle2 className="mx-auto size-12 text-whatsapp" />
            <h1 className="mt-3 text-2xl font-bold">{t("order.paid")}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {missing === 0 ? t("order.ready") : t("order.partial")}
            </p>
          </>
        ) : order.status === "expired" ? (
          <>
            <XCircle className="mx-auto size-12 text-destructive" />
            <h1 className="mt-3 text-2xl font-bold">{t("order.expired")}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{t("order.expiredD")}</p>
          </>
        ) : (
          <>
            <Clock className="mx-auto size-12 text-primary" />
            <h1 className="mt-3 text-2xl font-bold">{t("order.waiting")}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("order.waitingD")}
            </p>
          </>
        )}
        <p dir="ltr" className="mt-3 font-mono text-xs text-muted-foreground">
          #{shortId}
          {order.sandbox ? " · test" : ""}
        </p>
      </div>

      {order.status === "paid" ? (
        <section className="mt-4 rounded-2xl border border-primary bg-card p-5" aria-label={t("order.details")}>
          <h2 className="text-lg font-semibold">{t("order.details")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("order.share")}
          </p>
          <ul className="mt-4 space-y-4">
            {order.items.map((i) => (
              <li key={i.id}>
                <p className="text-sm font-semibold">{itemName(i.id, i.name)}</p>
                {i.file?.url ? (
                  <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border bg-background p-3">
                    <span dir="ltr" className="min-w-0 truncate text-left font-mono text-sm">
                      {i.file.name}
                    </span>
                    <Button asChild size="sm" className="shrink-0">
                      <a href={i.file.url} download={i.file.name} data-testid="download-file">
                        <Download className="size-4" />
                        {t("order.download")}
                      </a>
                    </Button>
                  </div>
                ) : null}
                <ul className="mt-2 space-y-2">
                  {i.codes.map((code, n) => (
                    <DeliveredCode key={`${i.id}-${n}`} code={code} />
                  ))}
                </ul>
                {unitsMissing(i) > 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {t("order.pending", { n: unitsMissing(i) })}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-4 rounded-2xl border border-border bg-card p-5">
        <ul className="space-y-2 text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <span className="min-w-0 truncate">
                {itemName(i.id, i.name)} × {i.qty}
              </span>
              <span className="shrink-0">{formatPrice(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <span className="text-muted-foreground">{t("cart.total")}</span>
          <span className="font-display text-xl font-bold text-primary">{formatPrice(order.total)}</span>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {order.status === "pending" && order.paymentUrl ? (
          <Button asChild size="lg">
            <a href={order.paymentUrl}>{t("order.complete")}</a>
          </Button>
        ) : null}
        {order.status === "expired" ? (
          <Button asChild size="lg">
            <Link to="/cart">{t("order.backCart")}</Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function DeliveredCode({ code }: { code: string }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border bg-background p-3">
      <span dir="ltr" data-testid="delivered-code" className="min-w-0 break-all text-left font-mono text-sm">
        {code}
      </span>
      <Button variant="secondary" size="sm" className="shrink-0" onClick={() => void copy()}>
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? t("order.copied") : t("order.copy")}
      </Button>
    </li>
  );
}
