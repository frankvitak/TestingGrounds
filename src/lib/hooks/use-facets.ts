"use client";

import { useQuery } from "@tanstack/react-query";
import type { FacetValue } from "@/types/search";

interface UseFacetsOptions {
  condition: string;
  make?: string[] | null;
}

interface FacetsResponse {
  facets: Record<string, FacetValue[]>;
}

/**
 * TanStack Query hook for fetching facets independently of search results.
 * Calls /api/facets with condition and optional make filter.
 * 5-minute stale time since facets change slowly.
 */
export function useFacets({ condition, make }: UseFacetsOptions) {
  const makeParam = make && make.length > 0 ? make.join(",") : undefined;

  const { data, isLoading } = useQuery<FacetsResponse>({
    queryKey: ["facets", condition, makeParam],
    queryFn: async () => {
      const params = new URLSearchParams({ condition });
      if (makeParam) {
        params.set("make", makeParam);
      }
      const res = await fetch(`/api/facets?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`Facets failed: ${res.status}`);
      }
      return res.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes — facets change slowly
  });

  return {
    facets: data?.facets,
    isLoading,
  };
}
