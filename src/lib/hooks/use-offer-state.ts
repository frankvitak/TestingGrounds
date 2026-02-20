"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@clerk/nextjs";
import type { AcceptedOfferState } from "@/lib/otd/detail-db";

const DEFAULT_STATE = (negotiationId: string): AcceptedOfferState => ({
  negotiationId,
  state: "not_reviewed",
  contactInfoSubmitted: false,
});

export function useOfferState(negotiationId: string) {
  const { isSignedIn } = useUser();
  const queryClient = useQueryClient();

  const query = useQuery<AcceptedOfferState>({
    queryKey: ["offer-state", negotiationId],
    queryFn: async () => {
      const res = await fetch(`/api/offer-state?negotiationId=${encodeURIComponent(negotiationId)}`);
      if (!res.ok) throw new Error("Failed to fetch offer state");
      return res.json();
    },
    enabled: !!isSignedIn && !!negotiationId,
    staleTime: 5 * 60 * 1000,
    placeholderData: DEFAULT_STATE(negotiationId),
  });

  const mutation = useMutation({
    mutationFn: async (state: AcceptedOfferState) => {
      const res = await fetch("/api/offer-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state),
      });
      if (!res.ok) throw new Error("Failed to save offer state");
      return res.json();
    },
    onMutate: async (newState) => {
      await queryClient.cancelQueries({ queryKey: ["offer-state", negotiationId] });
      const previous = queryClient.getQueryData<AcceptedOfferState>(["offer-state", negotiationId]);
      queryClient.setQueryData(["offer-state", negotiationId], newState);
      return { previous };
    },
    onError: (_err, _newState, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["offer-state", negotiationId], context.previous);
      }
    },
  });

  return {
    offerState: query.data ?? DEFAULT_STATE(negotiationId),
    isLoading: query.isLoading,
    setOfferState: (updater: AcceptedOfferState | ((prev: AcceptedOfferState) => AcceptedOfferState)) => {
      const current = query.data ?? DEFAULT_STATE(negotiationId);
      const next = typeof updater === "function" ? updater(current) : updater;
      mutation.mutate(next);
    },
  };
}
