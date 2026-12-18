import type { Product } from "./products";
import cards1 from "@/assets/products/cards-1.jpg.asset.json";
import cards2 from "@/assets/products/cards-2.jpg.asset.json";
import cards3 from "@/assets/products/cards-3.jpg.asset.json";
import cards4 from "@/assets/products/cards-4.jpg.asset.json";
import tools1 from "@/assets/products/tools-1.jpg.asset.json";
import tools2 from "@/assets/products/tools-2.jpg.asset.json";
import tools3 from "@/assets/products/tools-3.jpg.asset.json";
import tools4 from "@/assets/products/tools-4.jpg.asset.json";
import tiktok1 from "@/assets/products/tiktok-1.jpg.asset.json";
import tiktok2 from "@/assets/products/tiktok-2.jpg.asset.json";
import tiktok3 from "@/assets/products/tiktok-3.jpg.asset.json";
import tiktok4 from "@/assets/products/tiktok-4.jpg.asset.json";

const IMAGES: Record<Product["category"], Record<Product["artVariant"], string>> = {
  cards: { 1: cards1.url, 2: cards2.url, 3: cards3.url, 4: cards4.url },
  tools: { 1: tools1.url, 2: tools2.url, 3: tools3.url, 4: tools4.url },
  tiktok: { 1: tiktok1.url, 2: tiktok2.url, 3: tiktok3.url, 4: tiktok4.url },
};

/** The picture for a product: one per category and artwork style (the style the owner picks in /admin). */
export function productImage(product: Pick<Product, "category" | "artVariant">): string {
  return IMAGES[product.category][product.artVariant];
}
