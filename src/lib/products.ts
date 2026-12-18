export type CategoryId = "cards" | "tools" | "tiktok";

export interface Product {
  id: string;
  category: CategoryId;
  name: string;
  short: string;
  description: string;
  price: number;
  features: string[];
  /** Short latin label drawn on the product artwork. */
  artLabel: string;
  artValue: string;
  artVariant: 1 | 2 | 3 | 4;
  badge?: string;
}

export const CATEGORIES: { id: CategoryId; name: string; description: string }[] = [
  {
    id: "cards",
    name: "بطاقات فيزا وماستر",
    description: "بطاقات فيزا وماستر كارد مسبقة الدفع للشراء من الإنترنت.",
  },
  {
    id: "tools",
    name: "أدوات بايثون",
    description: "سكربتات وأدوات جاهزة للتشغيل مع شرح الاستخدام.",
  },
  {
    id: "tiktok",
    name: "شحن تيك توك",
    description: "اشحن عملات تيك توك بسرعة.",
  },
];

export function isCategoryId(value: unknown): value is CategoryId {
  return CATEGORIES.some((c) => c.id === value);
}

export function categoryName(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.name ?? "";
}
