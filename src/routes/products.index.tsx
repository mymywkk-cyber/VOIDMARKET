import { createFileRoute, Link } from "@tanstack/react-router";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORIES, isCategoryId } from "@/lib/products";
import { useLang } from "@/lib/i18n";
import { productsQueryOptions, useProducts } from "@/lib/products-query";
import { STORE } from "@/lib/store";

const title = `All products | ${STORE.name}`;
const description = "Browse Visa and Mastercard cards, Python tools and TikTok top-ups and add what you need to your cart.";

export const Route = createFileRoute("/products/")({
  validateSearch: (search: Record<string, unknown>): { cat?: string } => {
    const cat = search["cat"];
    return typeof cat === "string" && cat ? { cat } : {};
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => ({
    products: await context.queryClient.ensureQueryData(productsQueryOptions()),
  }),
  component: ProductsPage,
});

const chip =
  "rounded-full border px-4 py-1.5 text-sm transition-colors border-border text-muted-foreground hover:text-foreground";
const chipActive = "rounded-full border px-4 py-1.5 text-sm border-primary bg-primary text-primary-foreground";

function ProductsPage() {
  const { t } = useLang();
  const PRODUCTS = useProducts(Route.useLoaderData().products);
  const { cat } = Route.useSearch();
  const active = isCategoryId(cat) ? CATEGORIES.find((c) => c.id === cat) : undefined;
  const list = active ? PRODUCTS.filter((p) => p.category === active.id) : PRODUCTS;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold">{active ? t(`cat.${active.id}.name`) : t("products.all")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {active ? t(`cat.${active.id}.desc`) : t("products.allDesc")}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link to="/products" className={active ? chip : chipActive}>
          {t("products.filterAll")}
        </Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c.id}
            to="/products"
            search={{ cat: c.id }}
            className={active?.id === c.id ? chipActive : chip}
          >
            {t(`cat.${c.id}.name`)}
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} />
        ))}
      </div>
    </div>
  );
}
