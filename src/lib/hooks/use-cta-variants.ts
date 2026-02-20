"use client";

import { useQuery } from "@tanstack/react-query";
import { useCTATests } from "@/lib/stores/cta-tests";
import type { CTAVariantData } from "@/app/api/cta-variants/route";

export function useCTAVariants() {
  return useQuery<CTAVariantData>({
    queryKey: ["cta-variants"],
    queryFn: async () => {
      const res = await fetch("/api/cta-variants");
      if (!res.ok) throw new Error("Failed to fetch CTA variants");
      const data: CTAVariantData = await res.json();
      // Hydrate the Zustand store with server data
      useCTATests.getState().hydrate(data);
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
