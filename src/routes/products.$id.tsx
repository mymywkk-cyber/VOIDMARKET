import { createFileRoute, Link, notFound, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductArt } from "@/components/ProductArt";
import { Tilt3D } from "@/components/Tilt3D";
import { ProductCard } from "@/components/ProductCard";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/i18n";
import { productsQueryOptions, useProducts } from "@/lib/products-query";
import { formatPrice, STORE } from "@/lib/store";

export const Route = createFileRoute("/products/$id")({
  loader: async ({ params, context }) => {
    const products = await context.queryClient.ensureQueryData(productsQueryOptions());
    const product = products.find((p) => p.id === params.id);
    if (!product) throw notFound();
    return { product, products };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: `Product not found | ${STORE.name}` }, { name: "robots", content: "noindex" }],
      };
    }
    const { product } = loaderData;
    const title = `${product.name} | ${STORE.name}`;
    return {
      meta: [
        { title },
        { name: "description", content: product.short },
        { property: "og:title", content: title },
        { property: "og:description", content: product.short },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: ProductNotFound,
  errorComponent: ProductError,
  component: ProductPage,
});

function ProductNotFound() {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">{t("product.nf.t")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("product.nf.d")}</p>
      <Button asChild className="mt-6">
        <Link to="/products">{t("product.viewAll")}</Link>
      </Button>
    </div>
  );
}

function ProductError({ error }: ErrorComponentProps) {
  const { t } = useLang();
  console.error(error);
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">{t("product.err")}</h1>
      <Button asChild className="mt-6">
        <Link to="/products">{t("product.viewAll")}</Link>
      </Button>
    </div>
  );
}

function ProductPage() {
  const { id } = Route.useParams();
  const loaded = Route.useLoaderData();
  const { t, lp, dir } = useLang();
  const PRODUCTS = useProducts(loaded.products);
  const product = lp(PRODUCTS.find((p) => p.id === id) ?? loaded.product);
  const BackArrow = dir === "rtl" ? ArrowRight : ArrowLeft;
  const { add } = useCart();
  const navigate = useNavigate();
  const related = PRODUCTS.filter(
    (p) => p.category === product.category && p.id !== product.id,
  ).slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link
        to="/products"
        search={{ cat: product.category }}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <BackArrow className="size-4" />
        {t(`cat.${product.category}.name`)}
      </Link>

      <div className="mt-5 grid gap-8 md:grid-cols-2 md:items-start">
        <Tilt3D max={14}>
          <div className="panel-3d rounded-2xl border border-border bg-card p-5 [transform-style:preserve-3d] sm:p-8">
            <div className="pop-3d-lg">
              <ProductArt product={product} priority />
            </div>
          </div>
        </Tilt3D>
        <div>
          {product.badge ? (
            <span className="inline-block rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
              {product.badge}
            </span>
          ) : null}
          <h1 className="mt-2 text-3xl font-bold leading-snug">{product.name}</h1>
          <p className="mt-3 font-display text-2xl font-bold text-primary">
            {formatPrice(product.price)}
          </p>
          <p className="mt-4 leading-relaxed text-muted-foreground">{product.description}</p>
          <ul className="mt-5 space-y-2">
            {product.features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm">
                <Check className="size-4 shrink-0 text-whatsapp" />
                {f}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" className="btn-3d" onClick={() => {
              add(product.id);
              toast.success(t("product.added"), {
                action: { label: t("product.viewCart"), onClick: () => void navigate({ to: "/cart" }) },
              });
            }}>
              <ShoppingCart className="size-4" />
              {t("product.add")}
            </Button>
            <Button size="lg" variant="secondary" onClick={() => {
              add(product.id);
              void navigate({ to: "/cart" });
            }}>
              {t("product.buy")}
            </Button>
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-14">
          <h2 className="text-xl font-bold">{t("product.related")}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
