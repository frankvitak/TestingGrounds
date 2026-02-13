/**
 * PriceJourneyTimeline — Vertical timeline showing each step of the price negotiation.
 * Renders step badges, price cards with change indicators, tooltip icons,
 * a highlighted "current best" step, and dashed lines for pending steps.
 * Appends an "Offer Accepted" step when the offer state is accepted.
 */
"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Info,
  CheckCircle,
  Download,
  Eye,
  Clock,
} from "lucide-react";
import { PriceHistoryStep, AcceptedOfferState } from "@/lib/otd/detail-db";
import { formatPrice } from "@/lib/utils";

interface PriceJourneyTimelineProps {
  steps: PriceHistoryStep[];
  sellerPrice: number;
  offerState?: AcceptedOfferState;
}

export default function PriceJourneyTimeline({
  steps,
  sellerPrice,
  offerState,
}: PriceJourneyTimelineProps) {
  const [hoveredTooltip, setHoveredTooltip] = useState<number | null>(null);

  const totalSavings = sellerPrice - (steps.find((s) => s.isCurrent)?.price ?? sellerPrice);

  // Build the render list: actual steps + optional "Offer Accepted" synthetic step
  const isAccepted = offerState?.state === "accepted";

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-[var(--foreground)]">
          Price Journey
        </h3>
        {totalSavings > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">
            <ArrowDown className="h-3.5 w-3.5" />
            {formatPrice(totalSavings)} saved
          </span>
        )}
      </div>

      {/* Timeline */}
      <div className="relative">
        {steps.map((step, idx) => {
          const isLast = idx === steps.length - 1 && !isAccepted;
          const isPending = step.stepType === "pending";
          const isCurrent = step.isCurrent;

          return (
            <div key={step.stepNumber} className="relative flex gap-4">
              {/* Vertical connecting line */}
              {!isLast && (
                <div
                  className={`absolute left-[17px] top-10 w-0.5 ${
                    isPending || steps[idx + 1]?.stepType === "pending"
                      ? "border-l-2 border-dashed border-[var(--border)]"
                      : "bg-[var(--border)]"
                  }`}
                  style={{ height: "calc(100% - 16px)" }}
                />
              )}

              {/* Step number badge */}
              <div
                className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  isCurrent
                    ? "bg-green-500 text-white ring-4 ring-green-100"
                    : isPending
                      ? "bg-[var(--muted)] text-[var(--muted-foreground)] border-2 border-dashed border-[var(--border)]"
                      : "bg-[var(--primary)] text-white"
                }`}
              >
                {isCurrent ? (
                  <CheckCircle className="h-5 w-5" />
                ) : isPending ? (
                  <Clock className="h-4 w-4" />
                ) : (
                  step.stepNumber
                )}
              </div>

              {/* Step content card */}
              <div
                className={`flex-1 mb-6 rounded-lg border p-4 ${
                  isCurrent
                    ? "border-green-300 bg-green-50/50 shadow-sm shadow-green-100"
                    : isPending
                      ? "border-dashed border-[var(--border)] bg-[var(--muted)]/30"
                      : "border-[var(--border)] bg-[var(--card)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-semibold ${
                        isPending ? "text-[var(--muted-foreground)]" : "text-[var(--foreground)]"
                      }`}>
                        {step.label}
                      </p>

                      {/* Info tooltip */}
                      <div className="relative">
                        <button
                          onMouseEnter={() => setHoveredTooltip(step.stepNumber)}
                          onMouseLeave={() => setHoveredTooltip(null)}
                          className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                        {hoveredTooltip === step.stepNumber && (
                          <div className="absolute z-20 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 rounded-lg bg-[var(--foreground)] text-[var(--background)] text-xs p-3 shadow-lg">
                            {step.tooltipContent}
                            <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[var(--foreground)]" />
                          </div>
                        )}
                      </div>
                    </div>

                    <p className={`text-xs mt-1 ${
                      isPending ? "text-[var(--muted-foreground)]" : "text-[var(--muted-foreground)]"
                    }`}>
                      {step.description}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)] mt-1">
                      {new Date(step.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  {/* Price + change indicator */}
                  <div className="text-right">
                    <p className={`text-lg font-bold ${
                      isCurrent
                        ? "text-green-700"
                        : isPending
                          ? "text-[var(--muted-foreground)]"
                          : "text-[var(--foreground)]"
                    }`}>
                      {formatPrice(step.price)}
                    </p>
                    {step.priceChange !== 0 && (
                      <span
                        className={`inline-flex items-center gap-0.5 text-xs font-medium ${
                          step.priceChange < 0
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {step.priceChange < 0 ? (
                          <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUp className="h-3 w-3" />
                        )}
                        {formatPrice(Math.abs(step.priceChange))}
                      </span>
                    )}
                  </div>
                </div>

                {/* OTD view/download buttons on all offer steps */}
                {step.otdBreakdown && (
                  <div className="flex items-center gap-2 mt-3">
                    <button
                      onClick={() => alert("OTD breakdown view coming soon!")}
                      className={`inline-flex items-center gap-1.5 rounded-lg text-xs font-medium px-3 py-1.5 transition-colors ${
                        isCurrent
                          ? "bg-green-600 hover:bg-green-700 text-white"
                          : "border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--muted)] text-[var(--foreground)]"
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View OTD
                    </button>
                    <button
                      onClick={() => alert("OTD breakdown download coming soon!")}
                      className={`inline-flex items-center gap-1.5 rounded-lg text-xs font-medium px-3 py-1.5 transition-colors ${
                        isCurrent
                          ? "bg-green-600 hover:bg-green-700 text-white"
                          : "border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--muted)] text-[var(--foreground)]"
                      }`}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Synthetic "Offer Accepted" step */}
        {isAccepted && (
          <div className="relative flex gap-4">
            <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-500 text-white ring-4 ring-green-100">
              <CheckCircle className="h-5 w-5" />
            </div>
            <div className="flex-1 mb-6 rounded-lg border border-green-300 bg-green-50 p-4">
              <p className="text-sm font-semibold text-green-700">
                Offer Accepted!
              </p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">
                You accepted this offer
                {offerState.acceptedAt
                  ? ` on ${new Date(offerState.acceptedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}`
                  : ""}
                .
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
