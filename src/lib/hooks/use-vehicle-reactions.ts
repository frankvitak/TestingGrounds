"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@clerk/nextjs";
import { useVehicleReactions, type Reaction } from "@/lib/stores/vehicle-reactions";

export function useVehicleReactionsQuery() {
  const { isSignedIn, isLoaded } = useUser();

  // Clear store when user signs out
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      useVehicleReactions.getState().hydrate({});
    }
  }, [isLoaded, isSignedIn]);

  return useQuery<Record<string, Reaction>>({
    queryKey: ["user-reactions"],
    queryFn: async () => {
      const res = await fetch("/api/user-reactions");
      if (!res.ok) throw new Error("Failed to fetch reactions");
      const data = await res.json();
      useVehicleReactions.getState().hydrate(data.reactions);
      return data.reactions;
    },
    enabled: !!isSignedIn,
    staleTime: 5 * 60 * 1000,
  });
}
