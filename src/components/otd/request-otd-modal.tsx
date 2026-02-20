"use client";

import { useState } from "react";
import { CheckCircle, ArrowRight, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useRouter, usePathname } from "next/navigation";
import { useOTDStore } from "@/lib/stores/otd-store";
import type { VehicleListing } from "@/types/listing";

interface RequestOTDModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: VehicleListing;
}

export function RequestOTDModal({
  isOpen,
  onClose,
  vehicle,
}: RequestOTDModalProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { createNegotiation } = useOTDStore();
  const [submitted, setSubmitted] = useState(false);
  const [negotiationId, setNegotiationId] = useState<string>("");

  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;

  function formatPrice(price: number): string {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(price);
  }

  const handleSubmit = async () => {
    // Create negotiation in store
    const negId = await createNegotiation(vehicle.vin);
    setNegotiationId(negId);
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    setNegotiationId("");
    onClose();
  };

  const handleViewDetails = () => {
    const fromQuery = pathname ? `?from=${encodeURIComponent(pathname)}` : "";
    handleReset();
    router.push(`/otd/${negotiationId}${fromQuery}`);
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        {!submitted ? (
          // Confirmation step
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle>Request OTD Negotiation</DialogTitle>
            </DialogHeader>

            <div className="flex items-center gap-3 rounded-lg bg-muted p-4">
              <img
                src={vehicle.photos?.[0] || "/placeholder.jpg"}
                alt={title}
                className="h-16 w-20 rounded object-cover"
              />
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">
                  {vehicle.trim}
                </p>
                <p className="font-bold text-primary">
                  {formatPrice(vehicle.price)}
                </p>
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              Our AI agent will reach out to the dealer and negotiate the best
              out-the-door price for this vehicle. You'll be notified when we
              receive an offer.
            </p>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleSubmit} className="flex-1">
                Request OTD
              </Button>
            </div>
          </div>
        ) : (
          // Success step
          <div className="flex flex-col items-center text-center space-y-4 py-4">
            <DialogHeader>
              <DialogTitle>Request Submitted!</DialogTitle>
            </DialogHeader>

            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>

            <div>
              <p className="text-sm text-muted-foreground">
                Your AI agent is reaching out to the dealer now. You can check
                the status of your negotiation anytime.
              </p>
            </div>

            <div className="flex gap-2 w-full pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  handleReset();
                }}
                className="flex-1"
              >
                <Search className="mr-2 h-4 w-4" />
                Continue Browsing
              </Button>
              <Button onClick={handleViewDetails} className="flex-1">
                <ArrowRight className="mr-2 h-4 w-4" />
                View Details
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
