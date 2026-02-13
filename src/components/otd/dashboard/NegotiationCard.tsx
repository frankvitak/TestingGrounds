/**
 * NegotiationCard — Renders a single negotiation row in the dashboard list.
 * Shows vehicle thumbnail, title, dealer, status badge, prices, and relative timestamp.
 * Includes a VIN copy-to-clipboard button. Entire card links to the detail page.
 */
"use client";

import Link from "next/link";
import {
  Clock,
  Hourglass,
  MessageCircle,
  CheckCircle,
  XCircle,
  Copy,
  Check,
} from "lucide-react";
import { useState } from "react";
import { Negotiation, NegotiationStatus } from "@/lib/otd/db";
import { formatDistanceToNow } from "@/lib/chat-utils";
import { formatPrice } from "@/lib/utils";

const statusConfig: Record<
  NegotiationStatus,
  { color: string; bg: string; icon: React.ElementType }
> = {
  "Offer Pending Approval": {
    color: "text-amber-700",
    bg: "bg-amber-100",
    icon: Clock,
  },
  "Waiting for Dealer Response": {
    color: "text-[var(--accent-foreground)]",
    bg: "bg-[var(--accent)]",
    icon: Hourglass,
  },
  Negotiating: {
    color: "text-[var(--accent-foreground)]",
    bg: "bg-[var(--accent)]",
    icon: MessageCircle,
  },
  "Closed - Deal Made": {
    color: "text-green-700",
    bg: "bg-green-100",
    icon: CheckCircle,
  },
  "Closed - No Deal": {
    color: "text-red-700",
    bg: "bg-red-100",
    icon: XCircle,
  },
};

function StatusBadge({ status }: { status: NegotiationStatus }) {
  const config = statusConfig[status];
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${config.bg} ${config.color}`}
    >
      <Icon className="h-3 w-3" />
      {status}
    </span>
  );
}

function VinDisplay({ vin }: { vin: string }) {
  const [copied, setCopied] = useState(false);
  const shortVin = `...${vin.slice(-8)}`;

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(vin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
      title={`Full VIN: ${vin}\nClick to copy`}
    >
      <span className="font-mono">{shortVin}</span>
      {copied ? (
        <Check className="h-3 w-3 text-green-500" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </button>
  );
}

interface NegotiationCardProps {
  negotiation: Negotiation;
}

export default function NegotiationCard({
  negotiation,
}: NegotiationCardProps) {
  const {
    negotiationId,
    vehicleImage,
    status,
    dealershipName,
    vehicleYear,
    vehicleMake,
    vehicleModel,
    vehicleTrim,
    vin,
    sellerPrice,
    lowestOtdPrice,
    lastUpdated,
  } = negotiation;

  const timeAgo = formatDistanceToNow(new Date(lastUpdated), {
    addSuffix: true,
  });
  const absoluteDate = new Date(lastUpdated).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return (
    <Link href={`/otd/${negotiationId}`}>
      <div className="group rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm transition-all hover:shadow-md hover:border-[var(--primary)]/30 cursor-pointer">
        <div className="flex gap-4">
          {/* Vehicle Image */}
          <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-lg bg-[var(--muted)]">
            <img
              src={vehicleImage}
              alt={`${vehicleYear} ${vehicleMake} ${vehicleModel}`}
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
            />
          </div>

          {/* Main Info */}
          <div className="flex flex-1 flex-col justify-between min-w-0">
            <div>
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <h4 className="font-semibold text-[var(--foreground)] truncate">
                    {vehicleYear} {vehicleMake} {vehicleModel} {vehicleTrim}
                  </h4>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {dealershipName}
                  </p>
                </div>
                <StatusBadge status={status} />
              </div>
              <div className="mt-1">
                <VinDisplay vin={vin} />
              </div>
            </div>

            {/* Price row */}
            <div className="mt-2 flex items-center gap-6 flex-wrap">
              <div>
                <span className="text-xs text-[var(--muted-foreground)]">
                  Seller Price
                </span>
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  {formatPrice(sellerPrice)}
                </p>
              </div>
              <div>
                <span className="text-xs text-[var(--muted-foreground)]">
                  Lowest OTD
                </span>
                <p
                  className={`text-sm font-semibold ${
                    lowestOtdPrice && lowestOtdPrice < sellerPrice
                      ? "text-green-600"
                      : "text-[var(--foreground)]"
                  }`}
                >
                  {lowestOtdPrice ? formatPrice(lowestOtdPrice) : "Pending"}
                </p>
              </div>
              <div className="ml-auto text-right">
                <span
                  className="text-xs text-[var(--muted-foreground)]"
                  title={absoluteDate}
                >
                  {timeAgo}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
