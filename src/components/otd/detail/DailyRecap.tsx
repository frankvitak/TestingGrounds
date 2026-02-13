/**
 * DailyRecap — Shows the most recent AI status update always visible.
 * An "Expand" toggle opens a fixed-height scrollable container showing
 * all updates. Older entries lazy-load as the user scrolls back.
 * Overrides the latest message when an offer has been accepted.
 */
"use client";

import { useState, useRef, useCallback } from "react";
import { Bot, AlertTriangle, PartyPopper, ChevronDown } from "lucide-react";
import { DailyRecap as DailyRecapType, AcceptedOfferState } from "@/lib/otd/detail-db";

interface DailyRecapProps {
  recap: DailyRecapType[];
  vehicleTitle: string;
  dealerName: string;
  offerState?: AcceptedOfferState;
}

/** How many older entries to load per batch */
const BATCH_SIZE = 3;

export default function DailyRecapCard({
  recap,
  vehicleTitle,
  dealerName,
  offerState,
}: DailyRecapProps) {
  const [expanded, setExpanded] = useState(false);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isAccepted = offerState?.state === "accepted";
  const needsContact = isAccepted && !offerState.contactInfoSubmitted;

  let icon = <Bot className="h-5 w-5 text-[var(--primary)]" />;
  let borderColor = "border-l-[var(--primary)]";
  let latestMessage = recap[0]?.message ?? "";

  if (isAccepted && !needsContact) {
    icon = <PartyPopper className="h-5 w-5 text-green-600" />;
    borderColor = "border-l-green-500";
    latestMessage = `Congratulations! You've accepted the offer on your ${vehicleTitle} from ${dealerName}. Your contact information has been sent to the dealer — they'll be reaching out shortly to finalize the purchase. Great deal!`;
  } else if (needsContact) {
    icon = <AlertTriangle className="h-5 w-5 text-amber-600" />;
    borderColor = "border-l-amber-500";
    latestMessage = `You've accepted the offer on your ${vehicleTitle}, but haven't submitted your contact information yet. The dealer needs your details to finalize the deal — please complete the contact form so ${dealerName} can reach you.`;
  }

  const olderEntries = recap.slice(1);
  const hasHistory = olderEntries.length > 0;
  const shownEntries = olderEntries.slice(0, visibleCount);
  const hasMore = visibleCount < olderEntries.length;

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || !hasMore) return;
    // Load more when scrolled near the bottom
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) {
      setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, olderEntries.length));
    }
  }, [hasMore, olderEntries.length]);

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-2 px-6 pt-5 pb-3">
        {icon}
        <h3 className="text-sm font-semibold text-[var(--foreground)]">
          Daily Status Update
        </h3>
        <span className="ml-auto text-xs text-[var(--muted-foreground)]">
          {recap[0] &&
            new Date(recap[0].updatedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
        </span>
      </div>

      {/* Latest message — always visible */}
      <div className="px-6 pb-4">
        <div className={`border-l-4 ${borderColor} pl-4 py-1`}>
          <p className="text-sm text-[var(--foreground)] leading-relaxed">
            {latestMessage}
          </p>
        </div>
      </div>

      {/* Expand toggle */}
      {hasHistory && (
        <>
          <button
            onClick={() => {
              setExpanded(!expanded);
              if (!expanded) setVisibleCount(BATCH_SIZE);
            }}
            className="flex items-center gap-1.5 w-full px-6 py-2.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] border-t border-[var(--border)] transition-colors"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                expanded ? "rotate-180" : ""
              }`}
            />
            {expanded ? "Collapse" : "Expand"}
          </button>

          {/* Fixed-height scrollable history — lazy loads on scroll */}
          {expanded && (
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="max-h-64 overflow-y-auto border-t border-[var(--border)]"
            >
              {shownEntries.map((entry, i) => (
                <div
                  key={i}
                  className={`px-6 py-4 ${
                    i > 0 ? "border-t border-[var(--border)]" : ""
                  }`}
                >
                  <p className="text-xs font-medium text-[var(--muted-foreground)] mb-1.5">
                    {new Date(entry.updatedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                  <div className="border-l-4 border-l-[var(--border)] pl-4 py-1">
                    <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                      {entry.message}
                    </p>
                  </div>
                </div>
              ))}
              {hasMore && (
                <p className="px-6 py-3 text-xs text-center text-[var(--muted-foreground)]">
                  Scroll for older updates...
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
