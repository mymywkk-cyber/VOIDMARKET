import type { CSSProperties } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CreditCard, ShoppingCart, Terminal, Zap, Music2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ProductArt } from "@/components/ProductArt";
import { Tilt3D } from "@/components/Tilt3D";
import coinsAsset from "@/assets/products/tiktok-4.jpg.asset.json";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORIES } from "@/lib/products";
import { productsQueryOptions, useProducts } from "@/lib/products-query";
import { useLang } from "@/lib/i18n";
import { STORE } from "@/lib/store";

const title = `${STORE.name} | ${STORE.tagline}`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: STORE.description },
      { property: "og:title", content: title },
      { property: "og:description", content: STORE.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => ({
    products: await context.queryClient.ensureQueryData(productsQueryOptions()),
  }),
  component: Index,
});

const STEPS = [
  { icon: CreditCard, t: "home.step1.t", d: "home.step1.d" },
  { icon: ShoppingCart, t: "home.step2.t", d: "home.step2.d" },
  { icon: Zap, t: "home.step3.t", d: "home.step3.d" },
] as const;

const FAQ = [1, 2, 3, 4, 5] as const;

type HeroStyle = CSSProperties & { "--float-delay": string };

const CAT_ICON = { cards: CreditCard, tools: Terminal, tiktok: Music2 } as const;

function Index() {
  const { t } = useLang();
  const PRODUCTS = useProducts(Route.useLoaderData().products);
  const heroCard = PRODUCTS.find((p) => p.category === "cards");
  const heroTool = PRODUCTS.find((p) => p.category === "tools");
  const heroCoins = PRODUCTS.find((p) => p.category === "tiktok" && p.artVariant >= 2) ?? PRODUCTS.find((p) => p.category === "tiktok");
  const featured = PRODUCTS.filter((p) => p.category !== "tiktok").filter((_, i) => i % 2 === 0).slice(0, 4);

  return (
    <div>
      <section className="relative overflow-hidden" style={{ backgroundImage: "var(--gradient-hero)" }}>
        <div className="grid-floor" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-2 md:items-center md:py-20">
          <div>
            <span
              dir="ltr"
              className="inline-block rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-primary"
            >
              {t("home.chip")}
            </span>
            <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
              {t("home.h1a")}
              <span className="text-primary">{t("home.h1b")}</span>
              {t("home.h1c")}
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">{t("home.sub")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg" className="btn-3d">
                <Link to="/products">{t("home.browse")}</Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link to="/products" search={{ cat: "tools" }}>
                  <Terminal className="size-4" />
                  {t("home.python")}
                </Link>
              </Button>
            </div>
          </div>
          <Tilt3D className="mx-auto w-full max-w-sm" max={14}>
            <div className="stage-3d relative h-60 w-full sm:h-72" dir="ltr">
              {heroTool ? (
                <div
                  className="float-3d absolute left-0 top-0 w-[58%]"
                  style={{ transform: "translateZ(-70px) rotate(-7deg)", "--float-delay": "-1.5s" } as HeroStyle}
                >
                  <ProductArt product={heroTool} priority />
                </div>
              ) : null}
              {heroCoins ? (
                <div
                  className="float-3d absolute right-0 top-4 w-[52%]"
                  style={{ transform: "translateZ(10px) rotate(6deg)", "--float-delay": "-3s" } as HeroStyle}
                >
                  <ProductArt product={heroCoins} priority />
                </div>
              ) : null}
              {heroCard ? (
                <div
                  className="float-3d absolute bottom-0 left-[16%] w-[66%]"
                  style={{ transform: "translateZ(90px) rotate(-2deg)", "--float-delay": "0s" } as HeroStyle}
                >
                  <ProductArt product={heroCard} priority />
                </div>
              ) : null}
            </div>
          </Tilt3D>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-2xl font-bold">{t("home.categories")}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => {
            const Icon = CAT_ICON[c.id];
            return (
              <Link
                key={c.id}
                to={c.id === "tiktok" ? "/tiktok" : "/products"}
                search={c.id === "tiktok" ? {} : { cat: c.id }}
                className="rise-3d panel-3d flex items-center gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/60"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-6" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-lg font-semibold">{t(`cat.${c.id}.name`)}</span>
                  <span className="block text-sm text-muted-foreground">{t(`cat.${c.id}.desc`)}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-2xl font-bold">{t("home.featured")}</h2>
          <Link to="/products" className="text-sm text-primary hover:underline">
            {t("home.viewAll")}
          </Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="rise-3d panel-3d grid gap-6 overflow-hidden rounded-3xl border border-border bg-card p-6 md:grid-cols-2 md:items-center md:p-10">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary-glow">
              <Music2 className="size-4" />
              {t("cat.tiktok.name")}
            </span>
            <h2 className="mt-3 text-3xl font-bold leading-tight">{t("home.tiktok.t")}</h2>
            <p className="mt-2 max-w-md text-muted-foreground">{t("home.tiktok.d")}</p>
            <Button asChild size="lg" className="btn-3d mt-5">
              <Link to="/tiktok">{t("home.tiktok.cta")}</Link>
            </Button>
          </div>
          <Tilt3D className="mx-auto w-full max-w-sm" max={16}>
            <img
              src={coinsAsset.url}
              alt=""
              width={1080}
              height={720}
              loading="lazy"
              className="float-3d aspect-[3/2] w-full rounded-2xl object-cover shadow-lg"
            />
          </Tilt3D>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-2xl font-bold">{t("home.how")}</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="rise-3d panel-3d rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
                  <s.icon className="size-5" />
                </span>
                <span className="font-mono text-sm text-muted-foreground">0{i + 1}</span>
              </div>
              <h3 className="mt-3 text-lg font-semibold">{t(s.t)}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t(s.d)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-10">
        <h2 className="text-2xl font-bold">{t("faq.title")}</h2>
        <Accordion type="single" collapsible className="mt-5">
          {FAQ.map((n) => (
            <AccordionItem key={n} value={`faq-${n}`}>
              <AccordionTrigger>{t(`faq.${n}.q`)}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{t(`faq.${n}.a`)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  );
}
