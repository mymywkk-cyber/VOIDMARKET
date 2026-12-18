import { queryOptions, useQuery } from "@tanstack/react-query";
import type { Product } from "./products";
import { getProducts } from "./products.functions";

export const productsQueryOptions = () =>
  queryOptions({
    queryKey: ["products"],
    queryFn: () => getProducts(),
    staleTime: 30_000,
  });

/**
 * Products for a page whose loader already fetched them. The loader result seeds the query so
 * the first render never suspends: the server-rendered cache is not carried to the browser.
 */
export function useProducts(initial: Product[]): Product[] {
  return useQuery({ ...productsQueryOptions(), initialData: initial }).data;
}
