/**
 * Negotiation Detail Page — /otd/[id]
 *
 * Client component that resolves the negotiation from two sources:
 *   1. Static mock data in db.ts (neg-001 through neg-004)
 *   2. Zustand store (user-created negotiations via CTA buttons)
 *
 * When detail-db has rich data → renders DetailPageClient (full 70/30 layout).
 * Otherwise → shows a fallback with vehicle image, status, and basic info.
 */
"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { getNegotiationById, getChatMessages } from "@/lib/otd/db";
import {
  getNegotiationDetail,
  getDetailChatMessages,
} from "@/lib/otd/detail-db";
import { useOTDStore } from "@/lib/stores/otd-store";
import DetailPageClient from "@/components/otd/detail/DetailPageClient";

export default function OTDDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const { negotiations } = useOTDStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Wait for hydration + auth
  if (!hydrated || !isLoaded) {
    return (
      <div className="flex h-screen items-center justify-center text-[var(--muted-foreground)]">
        Loading…
      </div>
    );
  }

  if (!user) {
    router.push("/");
    return null;
  }

  // ── Resolve negotiation from both sources ──────────────────────
  const dbNeg = getNegotiationById(id);
  const storeNeg = Object.values(negotiations).find(
    (n) => n.negotiationId === id
  );

  if (!dbNeg && !storeNeg) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4">
        <p className="text-lg text-[var(--muted-foreground)]">
          Negotiation not found
        </p>
        <Link
          href="/otd"
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-[var(--muted)] transition-colors"
        >
          Back to My Negotiations
        </Link>
      </div>
    );
  }

  // Build vehicle title from whichever source we have
  const vehicleTitle = dbNeg
    ? `${dbNeg.vehicleYear} ${dbNeg.vehicleMake} ${dbNeg.vehicleModel} ${dbNeg.vehicleTrim}`
    : storeNeg
      ? `VIN ${storeNeg.vin}`
      : "Unknown Vehicle";

  // Try to load extended detail data (only exists for db.ts negotiations)
  const detail = getNegotiationDetail(id);
  const chatMessages = detail
    ? getDetailChatMessages(id)
    : dbNeg
      ? getChatMessages(id)
      : [];

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--background)]">
      {/* Header with breadcrumb */}
      <header className="shrink-0 z-30 border-b border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center gap-3">
            <Link
              href="/otd"
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              My Negotiations
            </Link>
            <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
            <span className="text-sm font-medium text-[var(--foreground)] truncate">
              {vehicleTitle}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-hidden mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8 w-full">
        {detail ? (
          <DetailPageClient detail={detail} chatMessages={chatMessages} />
        ) : dbNeg ? (
          /* Fallback for db.ts negotiations without extended detail data */
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden mt-6">
            <div className="relative w-full aspect-video bg-[var(--muted)]">
              <img
                src={dbNeg.vehicleImage}
                alt={vehicleTitle}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6">
              <h1 className="text-2xl font-bold text-[var(--foreground)]">
                {vehicleTitle}
              </h1>
              <p className="mt-1 text-[var(--muted-foreground)]">
                {dbNeg.dealershipName}
              </p>
              <div className="mt-4 inline-flex items-center rounded-full bg-[var(--muted)] px-3 py-1 text-sm font-medium text-[var(--foreground)]">
                {dbNeg.status}
              </div>
              <div className="mt-8 rounded-lg border border-dashed border-[var(--border)] p-8 text-center">
                <p className="text-[var(--muted-foreground)]">
                  Detailed negotiation view is not yet available for this
                  vehicle.
                </p>
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  Check back soon for offer history, dealer communication, and
                  negotiation timeline.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Fallback for Zustand-only negotiations (user-created) */
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden mt-6">
            <div className="p-6">
              <h1 className="text-2xl font-bold text-[var(--foreground)]">
                {vehicleTitle}
              </h1>
              <div className="mt-4 inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">
                {storeNeg?.status === "has_otd"
                  ? "OTD Offer Received"
                  : "Waiting for Dealer Response"}
              </div>
              <div className="mt-8 rounded-lg border border-dashed border-[var(--border)] p-8 text-center">
                <p className="text-[var(--muted-foreground)]">
                  Our AI agent is negotiating with the dealer on your behalf.
                </p>
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  You&apos;ll be notified when we receive an offer. Check back
                  soon for updates.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
