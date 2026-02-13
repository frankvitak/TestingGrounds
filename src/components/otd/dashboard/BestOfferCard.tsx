/**
 * BestOfferCard — Highlights the lowest OTD offer across all active negotiations.
 * Renders a branded card with price, vehicle info, and link to detail page.
 * Falls back to a neutral empty state when no offers exist yet.
 */
"use client";

import { Trophy } from "lucide-react";
import Link from "next/link";
import { BestOffer } from "@/lib/otd/db";
import { formatPrice } from "@/lib/utils";

interface BestOfferCardProps {
  offer: BestOffer | null;
}

export default function BestOfferCard({ offer }: BestOfferCardProps) {
  if (!offer) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="h-5 w-5 text-[var(--muted-foreground)]" />
          <h3 className="font-semibold text-[var(--foreground)]">Best Offer</h3>
        </div>
        <p className="text-[var(--muted-foreground)]">
          No OTD offers received yet. Your AI agent is working on it!
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[var(--primary)]/20 bg-[var(--accent)] p-6 shadow-sm">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Trophy className="h-5 w-5 text-[var(--primary)]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)] bg-[var(--primary)]/10 px-2 py-0.5 rounded-full">
              Best Offer
            </span>
          </div>
          <p className="text-4xl font-extrabold text-[var(--accent-foreground)] mt-2">
            {formatPrice(offer.lowestOtdPrice)}
          </p>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Out-The-Door Price
          </p>
        </div>
        <div className="text-right">
          <p className="font-semibold text-[var(--foreground)]">
            {offer.vehicleYear} {offer.vehicleMake} {offer.vehicleModel}{" "}
            {offer.vehicleTrim}
          </p>
          <p className="text-sm text-[var(--muted-foreground)]">
            {offer.dealershipName}
          </p>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {new Date(offer.offerDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          <Link
            href={`/otd/${offer.negotiationId}`}
            className="mt-2 inline-block text-sm font-medium text-[var(--primary)] hover:underline"
          >
            View Details &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
