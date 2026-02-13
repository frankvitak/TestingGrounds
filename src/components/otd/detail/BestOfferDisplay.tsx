/**
 * BestOfferDisplay — Prominent card showing the current best OTD offer.
 *
 * Renders a large price, savings badge, dealer info (via DealerAddressBlock),
 * and state-dependent CTAs:
 *   - not_reviewed: green "Accept" + gray "Not Interested"
 *   - declined: subtle "Changed Your Mind?" re-accept
 *   - accepted (no contact): amber "Complete Your Information"
 *   - accepted + contact: green badge + dealer phone link
 */
"use client";

import { CheckCircle, XCircle, ArrowDown, Phone, FileText } from "lucide-react";
import { AcceptedOfferState } from "@/lib/otd/detail-db";
import { formatPrice } from "@/lib/utils";
import DealerAddressBlock from "./DealerAddressBlock";

interface BestOfferDisplayProps {
  otdPrice: number;
  sellerPrice: number;
  dealerName: string;
  onAccept: () => void;
  onDecline: () => void;
  offerState: AcceptedOfferState;
  dealerPhone: string;
  dealerAddress: string;
  dealerDistance: string;
}

export default function BestOfferDisplay({
  otdPrice,
  sellerPrice,
  dealerName,
  onAccept,
  onDecline,
  offerState,
  dealerPhone,
  dealerAddress,
  dealerDistance,
}: BestOfferDisplayProps) {
  const savings = sellerPrice - otdPrice;
  const { state, contactInfoSubmitted } = offerState;

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
      {/* Price header */}
      <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Best OTD Offer
          </p>
          <p className="text-4xl font-bold text-[var(--foreground)] mt-1">
            {formatPrice(otdPrice)}
          </p>
          {savings > 0 && (
            <span className="inline-flex items-center gap-1 mt-2 rounded-full bg-green-100 px-2.5 py-1 text-sm font-semibold text-green-700">
              <ArrowDown className="h-3.5 w-3.5" />
              {formatPrice(savings)} below sticker
            </span>
          )}
        </div>
        <DealerAddressBlock
          dealerName={dealerName}
          dealerAddress={dealerAddress}
          dealerDistance={dealerDistance}
          dealerPhone={dealerPhone}
        />
      </div>

      {/* OTD download */}
      <button
        onClick={() => alert("OTD breakdown download coming soon!")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary)] hover:underline mb-5"
      >
        <FileText className="h-3.5 w-3.5" />
        View OTD Breakdown
      </button>

      {/* State-dependent CTA section */}
      <div className="border-t border-[var(--border)] pt-4">
        {state === "not_reviewed" && (
          <div className="flex flex-col gap-2">
            <button
              onClick={onAccept}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 transition-colors text-sm"
            >
              <CheckCircle className="h-5 w-5" />
              Accept This Offer
            </button>
            <button
              onClick={onDecline}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--muted)] hover:bg-[var(--border)] text-[var(--muted-foreground)] font-medium py-2 px-4 transition-colors text-sm"
            >
              <XCircle className="h-4 w-4" />
              Not Interested
            </button>
          </div>
        )}

        {state === "declined" && (
          <button
            onClick={onAccept}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--muted)] hover:bg-[var(--accent)] text-[var(--foreground)] font-medium py-2.5 px-4 transition-colors text-sm"
          >
            <CheckCircle className="h-4 w-4 text-green-600" />
            Changed Your Mind? Accept Offer
          </button>
        )}

        {state === "accepted" && !contactInfoSubmitted && (
          <button
            onClick={onAccept}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold py-3 px-4 transition-colors text-sm"
          >
            <FileText className="h-5 w-5" />
            Complete Your Information
          </button>
        )}

        {state === "accepted" && contactInfoSubmitted && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-4 py-3">
              <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-green-700">
                  Offer Accepted
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Your contact info has been sent to the dealer
                </p>
              </div>
            </div>
            <a
              href={`tel:${dealerPhone}`}
              className="flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--muted)] text-[var(--foreground)] font-medium py-2.5 px-4 transition-colors text-sm"
            >
              <Phone className="h-4 w-4" />
              Call Dealer: {dealerPhone}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
