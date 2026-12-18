import type { Product } from "@/lib/products";
import { productImage } from "@/lib/product-images";

/**
 * Product picture with the product's own label and value drawn on top, sized to the picture's
 * width so it reads the same in a cart row and on the product page.
 */
export function ProductArt({ product, priority = false }: { product: Product; priority?: boolean }) {
  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="relative aspect-[3/2] w-full overflow-hidden rounded-xl bg-muted shadow-lg [container-type:inline-size]"
    >
      <img
        src={productImage(product)}
        alt=""
        width={1080}
        height={720}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className="size-full object-cover"
      />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-background/85 to-transparent" />
      <div className="absolute inset-0 flex flex-col justify-between p-[5cqw]">
        <div className="flex items-start justify-between gap-2">
          {product.category === "cards" ? (
            <span />
          ) : (
            <span
              className={`max-w-[70%] truncate rounded-full bg-background/70 px-[3cqw] py-[1cqw] text-[4.2cqw] font-semibold backdrop-blur-sm ${product.category === "tools" ? "font-mono" : "font-display"}`}
            >
              {product.artLabel}
            </span>
          )}
          {product.category === "cards" ? (
            product.artLabel === "Mastercard" ? (
              <span className="flex">
                <span className="size-[9cqw] rounded-full bg-destructive" />
                <span className="-ml-[4cqw] size-[9cqw] rounded-full bg-gold/90" />
              </span>
            ) : (
              <span className="font-display text-[8cqw] font-bold italic leading-none tracking-wide">
                {product.artLabel || "VISA"}
              </span>
            )
          ) : null}
        </div>
        <div
          className={
            product.category === "tools"
              ? "truncate font-mono text-[5.5cqw] font-semibold text-primary-glow"
              : "font-display text-[12cqw] font-bold leading-none"
          }
        >
          {product.category === "tools" ? `>>> ${product.artValue}` : product.artValue}
        </div>
      </div>
    </div>
  );
}
