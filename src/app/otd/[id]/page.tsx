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
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronRight, LayoutDashboard } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import { getNegotiationById, getChatMessages } from "@/lib/otd/db";
import {
  getNegotiationDetail,
  getDetailChatMessages,
} from "@/lib/otd/detail-db";
import { useOTDStore } from "@/lib/stores/otd-store";
import { useNegotiationsQuery } from "@/lib/hooks/use-negotiations";
import { getVehicleByVin } from "@/lib/search/mock-listings";
import {
  buildDetailFromDbNeg,
  buildDetailFromStoreNeg,
  buildStarterChatMessages,
} from "@/lib/otd/build-detail";
import DetailPageClient from "@/components/otd/detail/DetailPageClient";

export default function OTDDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoading: negotiationsLoading } = useNegotiationsQuery();
  const { negotiations } = useOTDStore();
  const [hydrated, setHydrated] = useState(false);

  // Determine where the user came from for the back button
  const fromParam = searchParams.get("from");
  const backHref = fromParam || null; // e.g. "/vehicles/new/mock-001"
  const backLabel = fromParam?.startsWith("/vehicles") ? "Back to vehicle" : "Back";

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

  // Try to resolve full detail: hand-crafted first, then generated from catalog
  const handCraftedDetail = getNegotiationDetail(id);
  const detail = handCraftedDetail
    ?? (dbNeg ? buildDetailFromDbNeg(dbNeg) : undefined)
    ?? (storeNeg ? buildDetailFromStoreNeg(storeNeg) : undefined);

  const chatMessages = handCraftedDetail
    ? getDetailChatMessages(id)
    : detail
      ? buildStarterChatMessages(
          detail.negotiationId,
          getVehicleByVin(detail.vin)!,
          detail.lowestOtdPrice
        )
      : dbNeg
        ? getChatMessages(id)
        : [];

  // Build vehicle title from detail or base negotiation
  const vehicleTitle = detail
    ? `${detail.vehicleYear} ${detail.vehicleMake} ${detail.vehicleModel} ${detail.vehicleTrim}`
    : dbNeg
      ? `${dbNeg.vehicleYear} ${dbNeg.vehicleMake} ${dbNeg.vehicleModel} ${dbNeg.vehicleTrim}`
      : storeNeg
        ? `VIN ${storeNeg.vin}`
        : "Unknown Vehicle";

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--background)]">
      {/* Header with logo, back navigation, dashboard link, and breadcrumbs */}
      <header className="shrink-0 z-30 border-b border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              {/* Logo → home */}
              <Link href="/" className="shrink-0">
                <Image
                  src="/ce-logo-blue.svg"
                  alt="CarEdge"
                  width={140}
                  height={32}
                  priority
                />
              </Link>

              <div className="h-6 w-px bg-[var(--border)]" />

              {/* Contextual back button — goes to previous page (VDP, listings, or dashboard) */}
              {backHref ? (
                <Link
                  href={backHref}
                  className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {backLabel}
                </Link>
              ) : (
                <button
                  onClick={() => router.back()}
                  className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
              )}

              {/* Breadcrumb trail */}
              <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
              <span className="text-sm text-[var(--muted-foreground)] shrink-0">
                OTD Detail
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
              <span className="text-sm font-medium text-[var(--foreground)] truncate">
                {vehicleTitle}
              </span>
            </div>

            {/* Persistent dashboard link — always accessible */}
            <Link
              href="/otd"
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors shrink-0 ml-4"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Negotiation Dashboard</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-hidden mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8 w-full">
        {detail ? (
          <DetailPageClient detail={detail} chatMessages={chatMessages} />
        ) : (
          /* Bare fallback — vehicle not found in catalog */
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden mt-6">
            <div className="p-6">
              <h1 className="text-2xl font-bold text-[var(--foreground)]">
                {vehicleTitle}
              </h1>
              <div className="mt-4 inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">
                Waiting for Dealer Response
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
