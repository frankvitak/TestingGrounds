"use client";

import { useState } from "react";
import { CreditCard, CheckCircle, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import { useOTDStore } from "@/lib/stores/otd-store";
import type { VehicleListing } from "@/types/listing";

interface MockStripeModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle?: VehicleListing;
}

export function MockStripeModal({ isOpen, onClose, vehicle }: MockStripeModalProps) {
  const setFlag = useFeatureFlags((s) => s.setFlag);
  const { createNegotiation } = useOTDStore();
  const [step, setStep] = useState<"payment" | "processing">("payment");

  const handlePay = () => {
    setStep("processing");
    setFlag("showProData", true);

    // Auto-create negotiation, then close modal (stay on current page)
    setTimeout(async () => {
      if (vehicle) {
        await createNegotiation(vehicle.vin);
      }
      setStep("payment");
      onClose();
    }, 1200);
  };

  const handleClose = () => {
    setStep("payment");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        {step === "payment" ? (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle>Unlock PRO Negotiations</DialogTitle>
            </DialogHeader>

            <div className="rounded-lg border bg-muted/50 p-4 text-center">
              <p className="text-3xl font-bold">$49.99</p>
              <p className="text-sm text-muted-foreground">One-time payment</p>
            </div>

            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
                AI-powered dealer negotiations
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
                Verified out-the-door pricing
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
                Unlimited OTD requests
              </li>
            </ul>

            {/* Fake card form */}
            <div className="space-y-3">
              <div className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
                4242 4242 4242 4242
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
                  12 / 28
                </div>
                <div className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
                  424
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="outline" onClick={handleClose} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handlePay} className="flex-1">
                <CreditCard className="mr-2 h-4 w-4" />
                Pay $49.99
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center space-y-4 py-8">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <div>
              <p className="font-semibold">Payment successful!</p>
              <p className="text-sm text-muted-foreground mt-1">
                Starting your negotiation...
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
