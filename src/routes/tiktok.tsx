import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { Layers, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/ProductCard";
import { Tilt3D } from "@/components/Tilt3D";
import { useLang } from "@/lib/i18n";
import { productsQueryOptions, useProducts } from "@/lib/products-query";
import { STORE } from "@/lib/store";
import coinsAsset from "@/assets/products/tiktok-3.jpg.asset.json";

const title = `TikTok coin top-up | ${STORE.name}`;
const description = "TikTok coin packs for gifts and live streams. Pay with crypto and get your top-up on the order page.";

export const Route = createFileRoute("/tiktok")({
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
  errorComponent: TikTokError,
  notFoundComponent: () => null,
  component: TikTokPage,
});

function TikTokError({ error }: ErrorComponentProps) {
  const { t } = useLang();
  console.error(error);
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">{t("err.t")}</h1>
      <Button asChild className="mt-6">
        <Link to="/">{t("err.home")}</Link>
      </Button>
    </div>
  );
}

const FEATURES = [
  { icon: Zap, t: "tiktok.f1.t", d: "tiktok.f1.d" },
  { icon: ShieldCheck, t: "tiktok.f2.t", d: "tiktok.f2.d" },
  { icon: Layers, t: "tiktok.f3.t", d: "tiktok.f3.d" },
] as const;

function TikTokPage() {
  const { t } = useLang();
  const packs = useProducts(Route.useLoaderData().products).filter((p) => p.category === "tiktok");

  return (
    <div>
      <section className="relative overflow-hidden" style={{ backgroundImage: "var(--gradient-hero)" }}>
        <div className="grid-floor" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-2 md:items-center md:py-16">
          <div>
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl">{t("tiktok.title")}</h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">{t("tiktok.sub")}</p>
            <Button asChild size="lg" className="btn-3d mt-6">
              <a href="#packs">{t("home.tiktok.cta")}</a>
            </Button>
          </div>
          <Tilt3D className="mx-auto w-full max-w-sm" max={16}>
            <div className="float-3d overflow-hidden rounded-3xl border border-border panel-3d">
              <img
                src={coinsAsset.url}
                alt=""
                width={1080}
                height={720}
                fetchPriority="high"
                className="aspect-[3/2] w-full object-cover"
              />
            </div>
          </Tilt3D>
        </div>
      </section>

      <section id="packs" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10">
        <h2 className="text-2xl font-bold">{t("tiktok.packs")}</h2>
        {packs.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
            {t("tiktok.empty")}
          </p>
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {packs.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <ul className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.t} className="rise-3d panel-3d rounded-2xl border border-border bg-card p-5">
              <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
                <f.icon className="size-5" />
              </span>
              <h3 className="mt-3 text-lg font-semibold">{t(f.t)}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t(f.d)}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
