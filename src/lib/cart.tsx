import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { productsQueryOptions } from "./products-query";
import {
  addItem,
  cartCount,
  cartLines,
  cartTotal,
  setItemQty,
  type CartItems,
  type CartLine,
} from "./cart-utils";

const STORAGE_KEY = "voidmarket-cart";

interface CartValue {
  lines: CartLine[];
  count: number;
  total: number;
  add: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItems>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItems);
    } catch {
      // ignore broken storage
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, loaded]);

  const { data: products } = useQuery(productsQueryOptions());

  const value = useMemo<CartValue>(() => {
    const lines = cartLines(items, products ?? []);
    return {
      lines,
      count: cartCount(lines),
      total: cartTotal(lines),
      add: (id) => setItems((prev) => addItem(prev, id)),
      setQty: (id, qty) => setItems((prev) => setItemQty(prev, id, qty)),
      clear: () => setItems({}),
    };
  }, [items, products]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
