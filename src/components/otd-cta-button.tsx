"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { FileText, Clock, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RequestOTDModal } from "@/components/otd/request-otd-modal";
import { MockStripeModal } from "@/components/otd/mock-stripe-modal";
import { useOTDStore } from "@/lib/stores/otd-store";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import { useAuthModal } from "@/lib/hooks/use-auth-modal";
import { useCTATests, getSessionId } from "@/lib/stores/cta-tests";
import type { VehicleListing } from "@/types/listing";

const PENDING_VIN_KEY = "caredge-pending-otd-vin";

interface OTDCTAButtonProps {
  vehicle?: VehicleListing;
  vin?: string;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "outline";
  className?: string;
  onClick?: () => void;
  /** Where this button is rendered — controls which CTA variant is used */
  context?: "listing" | "vdp";
}

export function OTDCTAButton({
  vehicle,
  vin,
  size = "md",
  variant = "default",
  className = "",
  onClick,
  context = "listing",
}: OTDCTAButtonProps) {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const { openSignIn } = useAuthModal();
  const { getStatus, getBestOTD, getNegotiation } = useOTDStore();
  const showProData = useFeatureFlags((s) => s.showProData);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [stripeModalOpen, setStripeModalOpen] = useState(false);

  // CTA test variants
  const ctaStore = useCTATests();
  const activeCTAId = context === "vdp" ? ctaStore.activeVdpId : ctaStore.activeListingId;
  const ctaLabel = context === "vdp" ? ctaStore.getActiveVdpLabel() : ctaStore.getActiveListingLabel();

  const vehicleVin = vin || vehicle?.vin;

  // After sign-in redirect: auto-open Stripe if this vehicle's VIN was pending
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !vehicleVin) return;
    const pendingVin = localStorage.getItem(PENDING_VIN_KEY);
    if (pendingVin === vehicleVin && !showProData) {
      localStorage.removeItem(PENDING_VIN_KEY);
      setStripeModalOpen(true);
    } else if (pendingVin === vehicleVin && showProData) {
      localStorage.removeItem(PENDING_VIN_KEY);
      setRequestModalOpen(true);
    }
  }, [isLoaded, isSignedIn, vehicleVin, showProData]);

  if (!vehicleVin || !vehicle) {
    return null;
  }

  const status = getStatus(vehicleVin);
  const bestOTD = getBestOTD(vehicleVin);
  const negotiation = getNegotiation(vehicleVin);

  const sizeMap = {
    sm: { button: "text-sm", icon: "h-4 w-4" },
    md: { button: "text-base", icon: "h-5 w-5" },
    lg: { button: "text-lg", icon: "h-6 w-6" },
  };

  const sizes = sizeMap[size];

  /** Track a non-PRO CTA click (once per session per CTA) */
  const trackNonProClick = () => {
    if (!showProData) {
      ctaStore.trackClick(activeCTAId, getSessionId());
    }
  };

  // Signed in + PRO + has OTD
  if (isSignedIn && showProData && status === "has_otd" && bestOTD && negotiation) {
    return (
      <Button
        onClick={() => router.push(`/otd/${negotiation.negotiationId}`)}
        variant="default"
        className={`w-full gap-2 ${sizes.button} bg-green-600 hover:bg-green-700 ${className}`}
      >
        <DollarSign className={sizes.icon} />
        Best OTD ${bestOTD.toLocaleString()}
      </Button>
    );
  }

  // Signed in + PRO + pending
  if (isSignedIn && showProData && status === "pending" && negotiation) {
    return (
      <Button
        onClick={() => router.push(`/otd/${negotiation.negotiationId}`)}
        variant="outline"
        className={`w-full gap-2 ${sizes.button} ${className}`}
      >
        <Clock className={sizes.icon} />
        Waiting for Dealer
      </Button>
    );
  }

  // Signed in + PRO + no negotiation → request modal
  if (isSignedIn && showProData) {
    return (
      <>
        <Button
          onClick={() => setRequestModalOpen(true)}
          variant={variant}
          className={`w-full gap-2 ${sizes.button} ${className}`}
        >
          <FileText className={sizes.icon} />
          {ctaLabel}
        </Button>

        <RequestOTDModal
          isOpen={requestModalOpen}
          onClose={() => setRequestModalOpen(false)}
          vehicle={vehicle}
        />
      </>
    );
  }

  // Signed in + NOT PRO → Stripe modal
  if (isSignedIn && !showProData) {
    return (
      <>
        <Button
          onClick={() => {
            trackNonProClick();
            setStripeModalOpen(true);
          }}
          variant={variant}
          className={`w-full gap-2 ${sizes.button} ${className}`}
        >
          <FileText className={sizes.icon} />
          {ctaLabel}
        </Button>

        <MockStripeModal
          isOpen={stripeModalOpen}
          onClose={() => setStripeModalOpen(false)}
          vehicle={vehicle}
        />
      </>
    );
  }

  // Not signed in → store VIN, then prompt sign in
  return (
    <Button
      onClick={() => {
        trackNonProClick();
        localStorage.setItem(PENDING_VIN_KEY, vehicleVin);
        openSignIn();
      }}
      variant={variant}
      className={`w-full gap-2 ${sizes.button} ${className}`}
    >
      <FileText className={sizes.icon} />
      {ctaLabel}
    </Button>
  );
}
