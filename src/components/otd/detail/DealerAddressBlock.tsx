/**
 * DealerAddressBlock — Reusable dealer contact info block.
 *
 * Renders the dealer name with transparency score, distance badge, street address
 * (split at commas), and phone number as a tel: link. Used by both BestOfferDisplay
 * and WaitingForOfferDisplay so the layout stays consistent.
 */
"use client";

import { MapPin, Phone } from "lucide-react";
import { CompactTransparencyBadge, getDealerTransparency } from "@/components/transparency-score";

interface DealerAddressBlockProps {
  dealerName: string;
  dealerAddress: string;
  dealerDistance: string;
  dealerPhone: string;
}

export default function DealerAddressBlock({
  dealerName,
  dealerAddress,
  dealerDistance,
  dealerPhone,
}: DealerAddressBlockProps) {
  // Split address into street line and city/state/zip line
  const addressParts = dealerAddress.split(",");
  const streetLine = addressParts[0] ?? "";
  const cityStateLine = addressParts.slice(1).join(",").trim();

  const { score, grade } = getDealerTransparency(dealerName);

  return (
    <div className="text-right">
      {/* Dealer name + transparency + distance badge */}
      <div className="flex items-center justify-end gap-2">
        <CompactTransparencyBadge score={score} grade={grade} size="sm" />
        <p className="text-sm font-medium text-[var(--foreground)]">
          {dealerName}
        </p>
        <span className="inline-flex items-center rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs font-medium text-[var(--accent-foreground)]">
          {dealerDistance}
        </span>
      </div>

      {/* Address */}
      <div className="flex items-start justify-end gap-1.5 mt-1.5">
        <MapPin className="h-3.5 w-3.5 mt-0.5 text-[var(--muted-foreground)] shrink-0" />
        <div className="text-right">
          <p className="text-xs text-[var(--muted-foreground)]">{streetLine}</p>
          {cityStateLine && (
            <p className="text-xs text-[var(--muted-foreground)]">
              {cityStateLine}
            </p>
          )}
        </div>
      </div>

      {/* Phone */}
      <div className="flex items-center justify-end gap-1.5 mt-1">
        <Phone className="h-3.5 w-3.5 text-[var(--muted-foreground)] shrink-0" />
        <a
          href={`tel:${dealerPhone}`}
          className="text-xs font-medium text-[var(--primary)] hover:underline"
        >
          {dealerPhone}
        </a>
      </div>
    </div>
  );
}
