/**
 * WaitingForOfferDisplay — Shown when the AI agent has reached out to the
 * dealer but no OTD price has been received yet (lowestOtdPrice === null).
 *
 * Mirrors the visual weight of BestOfferDisplay so the sticky OTD area always
 * has meaningful content, regardless of negotiation stage. Uses the shared
 * DealerAddressBlock for consistent dealer contact rendering.
 */
"use client";

import { Clock } from "lucide-react";
import DealerAddressBlock from "./DealerAddressBlock";

interface WaitingForOfferDisplayProps {
  dealerName: string;
  lastUpdated: string;
  dealerPhone: string;
  dealerAddress: string;
  dealerDistance: string;
}

export default function WaitingForOfferDisplay({
  dealerName,
  lastUpdated,
  dealerPhone,
  dealerAddress,
  dealerDistance,
}: WaitingForOfferDisplayProps) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Best OTD Offer
          </p>
          <div className="flex items-center gap-2.5 mt-2">
            {/* Pulsing amber dot */}
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500" />
            </span>
            <p className="text-xl font-bold text-[var(--foreground)]">
              Waiting for Dealer OTD
            </p>
          </div>
        </div>
        <DealerAddressBlock
          dealerName={dealerName}
          dealerAddress={dealerAddress}
          dealerDistance={dealerDistance}
          dealerPhone={dealerPhone}
        />
      </div>

      {/* Info box */}
      <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3">
        <div className="flex items-start gap-2.5">
          <Clock className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-700">
              Reaching Out &mdash; Awaiting Response
            </p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              Your AI agent has reached out to the dealer and is waiting for
              them to respond with their out-the-door price. Most dealers
              respond within 1&ndash;2 business days.
            </p>
          </div>
        </div>
      </div>

      {/* Last activity */}
      <p className="text-xs text-[var(--muted-foreground)] mt-3">
        Last activity:{" "}
        {new Date(lastUpdated).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })}
      </p>
    </div>
  );
}
