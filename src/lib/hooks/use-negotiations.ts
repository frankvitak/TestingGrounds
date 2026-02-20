"use client";

import { useQuery } from "@tanstack/react-query";
import { useUser } from "@clerk/nextjs";
import { useOTDStore, type Negotiation } from "@/lib/stores/otd-store";

export function useNegotiationsQuery() {
  const { isSignedIn } = useUser();

  return useQuery<Record<string, Negotiation>>({
    queryKey: ["user-negotiations"],
    queryFn: async () => {
      const res = await fetch("/api/user-negotiations");
      if (!res.ok) throw new Error("Failed to fetch negotiations");
      const data = await res.json();
      useOTDStore.getState().hydrate(data.negotiations);
      return data.negotiations;
    },
    enabled: !!isSignedIn,
    staleTime: 5 * 60 * 1000,
  });
}
