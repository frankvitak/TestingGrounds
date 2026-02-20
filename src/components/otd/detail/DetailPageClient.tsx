/**
 * DetailPageClient — Client-side orchestrator for the negotiation detail page.
 *
 * Manages offer acceptance state (persisted to Vercel KV via useOfferState hook),
 * controls the AcceptOfferFlow modal, and arranges all detail components in a 70/30 layout.
 */
"use client";

import { useState, useCallback } from "react";
import { ChatMessage } from "@/lib/otd/db";
import {
  NegotiationDetail,
  ContactFormData,
} from "@/lib/otd/detail-db";
import { useOfferState } from "@/lib/hooks/use-offer-state";
import VehicleHero from "./VehicleHero";
import VehicleInfoCard from "./VehicleInfoCard";
import PriceJourneyTimeline from "./PriceJourneyTimeline";
import DailyRecapCard from "./DailyRecap";
import VINChat from "./VINChat";
import BestOfferDisplay from "./BestOfferDisplay";
import WaitingForOfferDisplay from "./WaitingForOfferDisplay";
import AcceptOfferFlow from "./AcceptOfferFlow";
import DocumentsSection from "./DocumentsSection";

interface DetailPageClientProps {
  detail: NegotiationDetail;
  chatMessages: ChatMessage[];
}

export default function DetailPageClient({
  detail,
  chatMessages,
}: DetailPageClientProps) {
  const { offerState, setOfferState } = useOfferState(detail.negotiationId);
  const [modalOpen, setModalOpen] = useState(false);
  /** When true, the modal skips the celebration and goes straight to the form */
  const [skipCelebration, setSkipCelebration] = useState(false);

  const vehicleTitle = `${detail.vehicleYear} ${detail.vehicleMake} ${detail.vehicleModel} ${detail.vehicleTrim}`;

  // --- Callbacks ---

  const handleAccept = useCallback(() => {
    if (offerState.state === "accepted" && !offerState.contactInfoSubmitted) {
      // Already accepted but no contact info — skip celebration
      setSkipCelebration(true);
    } else {
      setSkipCelebration(false);
    }

    // Set state to accepted (idempotent if already accepted)
    setOfferState((prev) => ({
      ...prev,
      state: "accepted",
      acceptedAt: prev.acceptedAt ?? new Date().toISOString(),
    }));
    setModalOpen(true);
  }, [offerState, setOfferState]);

  const handleDecline = useCallback(() => {
    setOfferState((prev) => ({ ...prev, state: "declined" }));
  }, [setOfferState]);

  const handleContactComplete = useCallback(
    (contactInfo: ContactFormData) => {
      setOfferState((prev) => ({
        ...prev,
        contactInfoSubmitted: true,
        contactInfo,
      }));
    },
    [setOfferState]
  );

  // Check if this negotiation has an OTD offer to display
  const hasOffer = detail.lowestOtdPrice !== null;

  return (
    <>
      <div className="flex flex-col lg:flex-row gap-6 h-full overflow-hidden">
        {/* Left column — internally scrollable */}
        <div className="flex-1 lg:w-[70%] overflow-y-auto space-y-6 py-6">
          {/* OTD section — scrolls with the rest of the left column */}
          {hasOffer ? (
            <BestOfferDisplay
              otdPrice={detail.lowestOtdPrice!}
              sellerPrice={detail.sellerPrice}
              dealerName={detail.dealershipName}
              onAccept={handleAccept}
              onDecline={handleDecline}
              offerState={offerState}
              dealerPhone={detail.dealer.phone}
              dealerAddress={detail.dealer.address}
              dealerDistance={detail.dealer.distance}
            />
          ) : (
            <WaitingForOfferDisplay
              dealerName={detail.dealershipName}
              lastUpdated={detail.lastUpdated}
              dealerPhone={detail.dealer.phone}
              dealerAddress={detail.dealer.address}
              dealerDistance={detail.dealer.distance}
            />
          )}

          {/* Image + Specs card — side by side, equal height */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-stretch gap-6">
              {/* Single image — ~40% */}
              <div className="md:w-[40%] shrink-0">
                <VehicleHero images={detail.images} vehicleTitle={vehicleTitle} />
              </div>
              {/* Specs grid — ~60%, stretches to match image height */}
              <div className="flex-1 min-w-0">
                <VehicleInfoCard detail={detail} />
              </div>
            </div>
          </div>

          {/* Daily recap — moved above timeline */}
          <DailyRecapCard
            recap={detail.dailyRecap}
            vehicleTitle={vehicleTitle}
            dealerName={detail.dealershipName}
            offerState={hasOffer ? offerState : undefined}
          />

          {/* Price negotiation timeline */}
          <PriceJourneyTimeline
            steps={detail.priceHistory}
            sellerPrice={detail.sellerPrice}
            offerState={hasOffer ? offerState : undefined}
          />

          {/* Documents received */}
          <DocumentsSection documents={detail.documents} />
        </div>

        {/* Right column — VINChat fills full height */}
        <div className="lg:w-[30%] lg:min-w-[320px] h-full py-6">
          <VINChat
            messages={chatMessages}
            vin={detail.vin}
            vehicleTitle={vehicleTitle}
          />
        </div>
      </div>

      {/* Accept offer modal */}
      {hasOffer && (
        <AcceptOfferFlow
          isOpen={modalOpen}
          onClose={() => {
            setModalOpen(false);
            // If the user never completed the contact form, treat as declined
            setOfferState((prev) =>
              prev.state === "accepted" && !prev.contactInfoSubmitted
                ? { ...prev, state: "declined" }
                : prev
            );
          }}
          onComplete={handleContactComplete}
          otdPrice={detail.lowestOtdPrice!}
          sellerPrice={detail.sellerPrice}
          vehicleTitle={vehicleTitle}
          dealerName={detail.dealershipName}
          skipCelebration={skipCelebration}
        />
      )}
    </>
  );
}
