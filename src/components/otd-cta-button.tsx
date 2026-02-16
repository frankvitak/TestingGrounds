"use client";

import { FileText, Clock, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RequestOTDModal } from "@/components/otd/request-otd-modal";
import { MockStripeModal } from "@/components/otd/mock-stripe-modal";
import { useOTDCTAState } from "@/lib/hooks/use-otd-cta-state";
import type { VehicleListing } from "@/types/listing";

interface OTDCTAButtonProps {
  vehicle?: VehicleListing;
  vin?: string;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "outline";
  className?: string;
  context?: "listing" | "vdp";
}

const SIZE_MAP = {
  sm: { button: "text-sm", icon: "h-4 w-4" },
  md: { button: "text-base", icon: "h-5 w-5" },
  lg: { button: "text-lg", icon: "h-6 w-6" },
};

export function OTDCTAButton({
  vehicle,
  vin,
  size = "md",
  variant = "default",
  className = "",
  context = "listing",
}: OTDCTAButtonProps) {
  const {
    state,
    ctaLabel,
    bestOTD,
    requestModalOpen,
    stripeModalOpen,
    setRequestModalOpen,
    setStripeModalOpen,
    handleClick,
  } = useOTDCTAState(vehicle, vin, context);

  if (!vehicle?.vin && !vin) return null;

  const sizes = SIZE_MAP[size];

  if (state === "pro-has-otd") {
    return (
      <Button
        onClick={handleClick}
        variant="default"
        className={`w-full gap-2 ${sizes.button} bg-green-600 hover:bg-green-700 ${className}`}
      >
        <DollarSign className={sizes.icon} />
        Best OTD ${bestOTD?.toLocaleString()}
      </Button>
    );
  }

  if (state === "pro-pending") {
    return (
      <Button
        onClick={handleClick}
        variant="outline"
        className={`w-full gap-2 ${sizes.button} ${className}`}
      >
        <Clock className={sizes.icon} />
        Waiting for Dealer
      </Button>
    );
  }

  return (
    <>
      <Button
        onClick={handleClick}
        variant={variant}
        className={`w-full gap-2 ${sizes.button} ${className}`}
      >
        <FileText className={sizes.icon} />
        {ctaLabel}
      </Button>

      {state === "pro-none" && vehicle && (
        <RequestOTDModal
          isOpen={requestModalOpen}
          onClose={() => setRequestModalOpen(false)}
          vehicle={vehicle}
        />
      )}

      {state === "non-pro" && vehicle && (
        <MockStripeModal
          isOpen={stripeModalOpen}
          onClose={() => setStripeModalOpen(false)}
          vehicle={vehicle}
        />
      )}
    </>
  );
}
