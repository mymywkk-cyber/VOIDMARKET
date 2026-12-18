import type { CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Product } from "@/lib/products";
import { useLang } from "@/lib/i18n";
import { formatPrice } from "@/lib/store";
import { ProductArt } from "./ProductArt";
import { Tilt3D } from "./Tilt3D";

export function ProductCard({ product: source, index = 0 }: { product: Product; index?: number }) {
  const { t, lp, dir } = useLang();
  const product = lp(source);
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  const style: CSSProperties & { "--sway-delay": string } = { "--sway-delay": `${(index % 4) * -1.3}s` };
  return (
    <div className="rise-3d h-full" style={style}>
      <Tilt3D className="h-full">
        <Link
          to="/products/$id"
          params={{ id: product.id }}
          className="group panel-3d flex h-full flex-col rounded-2xl border border-border bg-card p-3 transition-colors [transform-style:preserve-3d] hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <div className="pop-3d relative">
            <ProductArt product={product} />
            {product.badge ? (
              <span className="absolute end-2 top-2 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground shadow-lg">
                {product.badge}
              </span>
            ) : null}
          </div>
          <div className="flex flex-1 flex-col px-1 pt-3">
            <span className="text-xs text-muted-foreground">{t(`cat.${product.category}.name`)}</span>
            <h3 className="mt-1 text-base font-semibold leading-snug">{product.name}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.short}</p>
            <div className="mt-auto flex items-center justify-between gap-2 pt-4">
              <span className="font-display text-lg font-bold text-primary-glow">{formatPrice(product.price)}</span>
              <span className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors group-hover:text-foreground">
                {t("product.details")}
                <Arrow className="size-4" />
              </span>
            </div>
          </div>
        </Link>
      </Tilt3D>
    </div>
  );
}
