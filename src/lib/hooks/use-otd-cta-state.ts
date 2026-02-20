"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useOTDStore } from "@/lib/stores/otd-store";
import { useNegotiationsQuery } from "@/lib/hooks/use-negotiations";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import { useAuthModal } from "@/lib/hooks/use-auth-modal";
import { useCTATests } from "@/lib/stores/cta-tests";
import { useCTAVariants } from "@/lib/hooks/use-cta-variants";
import { trackCTAClick } from "@/lib/mixpanel";
import type { VehicleListing } from "@/types/listing";

const PENDING_VIN_KEY = "caredge-pending-otd-vin";

type CTAState =
  | "loading"
  | "signed-out"
  | "non-pro"
  | "pro-none"
  | "pro-pending"
  | "pro-has-otd";

interface OTDCTAStateResult {
  state: CTAState;
  ctaLabel: string;
  bestOTD: number | undefined;
  negotiationId: string | undefined;
  requestModalOpen: boolean;
  stripeModalOpen: boolean;
  setRequestModalOpen: (open: boolean) => void;
  setStripeModalOpen: (open: boolean) => void;
  handleClick: () => void;
}

export function useOTDCTAState(
  vehicle: VehicleListing | undefined,
  vin: string | undefined,
  context: "listing" | "vdp" = "listing",
  placement?: "verified_otd" | "market_insights"
): OTDCTAStateResult {
  const router = useRouter();
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useUser();
  const { openSignIn } = useAuthModal();
  useNegotiationsQuery();
  const { getStatus, getBestOTD, getNegotiation } = useOTDStore();
  const showProData = useFeatureFlags((s) => s.showProData);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [stripeModalOpen, setStripeModalOpen] = useState(false);

  // Ensure CTA variants are hydrated from server
  useCTAVariants();
  const ctaStore = useCTATests();

  // Pick the right variant set based on context + placement
  let activeCTAId: string;
  let ctaLabel: string;
  if (context === "vdp" && placement === "verified_otd") {
    activeCTAId = ctaStore.activeVdpOtdCellId;
    ctaLabel = ctaStore.getActiveVdpOtdCellLabel();
  } else if (context === "vdp") {
    activeCTAId = ctaStore.activeVdpId;
    ctaLabel = ctaStore.getActiveVdpLabel();
  } else {
    activeCTAId = ctaStore.activeListingId;
    ctaLabel = ctaStore.getActiveListingLabel();
  }

  const vehicleVin = vin || vehicle?.vin;

  // After sign-in redirect: auto-open relevant modal
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !vehicleVin) return;
    const pendingVin = localStorage.getItem(PENDING_VIN_KEY);
    if (pendingVin === vehicleVin) {
      localStorage.removeItem(PENDING_VIN_KEY);
      if (showProData) {
        setRequestModalOpen(true);
      } else {
        setStripeModalOpen(true);
      }
    }
  }, [isLoaded, isSignedIn, vehicleVin, showProData]);

  const status = vehicleVin ? getStatus(vehicleVin) : "none";
  const bestOTD = vehicleVin ? getBestOTD(vehicleVin) : undefined;
  const negotiation = vehicleVin ? getNegotiation(vehicleVin) : undefined;

  // Derive state
  let state: CTAState = "loading";
  if (!isLoaded) {
    state = "loading";
  } else if (!isSignedIn) {
    state = "signed-out";
  } else if (!showProData) {
    state = "non-pro";
  } else if (status === "has_otd" && bestOTD && negotiation) {
    state = "pro-has-otd";
  } else if (status === "pending" && negotiation) {
    state = "pro-pending";
  } else {
    state = "pro-none";
  }

  const handleClick = useCallback(() => {
    // Track every CTA click in Mixpanel
    trackCTAClick(ctaLabel, context, placement);

    const fromQuery = pathname ? `?from=${encodeURIComponent(pathname)}` : "";
    switch (state) {
      case "pro-has-otd":
        if (negotiation) router.push(`/otd/${negotiation.negotiationId}${fromQuery}`);
        break;
      case "pro-pending":
        if (negotiation) router.push(`/otd/${negotiation.negotiationId}${fromQuery}`);
        break;
      case "pro-none":
        setRequestModalOpen(true);
        break;
      case "non-pro":
        setStripeModalOpen(true);
        break;
      case "signed-out":
        if (vehicleVin) localStorage.setItem(PENDING_VIN_KEY, vehicleVin);
        openSignIn();
        break;
    }
  }, [state, negotiation, vehicleVin, router, pathname, openSignIn, ctaLabel, context, placement]);

  return {
    state,
    ctaLabel,
    bestOTD,
    negotiationId: negotiation?.negotiationId,
    requestModalOpen,
    stripeModalOpen,
    setRequestModalOpen,
    setStripeModalOpen,
    handleClick,
  };
}
