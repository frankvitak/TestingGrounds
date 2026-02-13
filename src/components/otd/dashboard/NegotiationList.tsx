/**
 * NegotiationList — Tabbed list of active/closed negotiations with sorting controls.
 * Wraps NegotiationCard components in a scrollable container.
 * Sorting options: date, vehicle, status, dealer, OTD price.
 */
"use client";

import { useState, useMemo } from "react";
import { ArrowUpDown, Inbox } from "lucide-react";
import { Negotiation } from "@/lib/otd/db";
import NegotiationCard from "./NegotiationCard";

type Tab = "active" | "closed";
type SortField = "lastUpdated" | "vehicle" | "status" | "dealer" | "otdPrice";
type SortOrder = "asc" | "desc";

interface NegotiationListProps {
  activeNegotiations: Negotiation[];
  closedNegotiations: Negotiation[];
}

export default function NegotiationList({
  activeNegotiations,
  closedNegotiations,
}: NegotiationListProps) {
  const [activeTab, setActiveTab] = useState<Tab>("active");
  const [sortField, setSortField] = useState<SortField>("lastUpdated");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const negotiations =
    activeTab === "active" ? activeNegotiations : closedNegotiations;

  const sorted = useMemo(() => {
    const items = [...negotiations];
    items.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "lastUpdated":
          cmp =
            new Date(a.lastUpdated).getTime() -
            new Date(b.lastUpdated).getTime();
          break;
        case "vehicle":
          cmp = `${a.vehicleMake} ${a.vehicleModel}`.localeCompare(
            `${b.vehicleMake} ${b.vehicleModel}`
          );
          break;
        case "status":
          cmp = a.status.localeCompare(b.status);
          break;
        case "dealer":
          cmp = a.dealershipName.localeCompare(b.dealershipName);
          break;
        case "otdPrice":
          cmp = (a.lowestOtdPrice ?? Infinity) - (b.lowestOtdPrice ?? Infinity);
          break;
      }
      return sortOrder === "asc" ? cmp : -cmp;
    });
    return items;
  }, [negotiations, sortField, sortOrder]);

  const handleSortChange = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder(field === "lastUpdated" ? "desc" : "asc");
    }
  };

  return (
    <div className="flex flex-col min-h-0 flex-1">
      {/* Tab Navigation */}
      <div className="shrink-0 flex items-center justify-between border-b border-[var(--border)] mb-4">
        <div className="flex">
          <button
            onClick={() => setActiveTab("active")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "active"
                ? "border-[var(--primary)] text-[var(--primary)]"
                : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            Active ({activeNegotiations.length})
          </button>
          <button
            onClick={() => setActiveTab("closed")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "closed"
                ? "border-[var(--primary)] text-[var(--primary)]"
                : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            Closed ({closedNegotiations.length})
          </button>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-2 pb-2">
          <ArrowUpDown className="h-4 w-4 text-[var(--muted-foreground)]" />
          <select
            value={sortField}
            onChange={(e) => handleSortChange(e.target.value as SortField)}
            className="text-sm bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-[var(--foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
          >
            <option value="lastUpdated">Date Updated</option>
            <option value="vehicle">Vehicle</option>
            <option value="status">Status</option>
            <option value="dealer">Dealer</option>
            <option value="otdPrice">OTD Price</option>
          </select>
          <button
            onClick={() =>
              setSortOrder(sortOrder === "asc" ? "desc" : "asc")
            }
            className="text-xs px-2 py-1 rounded border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            {sortOrder === "asc" ? "↑ Asc" : "↓ Desc"}
          </button>
        </div>
      </div>

      {/* Negotiation Cards - scrollable */}
      <div className="flex-1 overflow-y-auto space-y-3">
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Inbox className="h-12 w-12 text-[var(--muted-foreground)] mb-3 opacity-50" />
            <p className="text-[var(--muted-foreground)]">
              {activeTab === "active"
                ? "No active negotiations"
                : "No closed negotiations"}
            </p>
            {activeTab === "active" && (
              <p className="text-sm text-[var(--muted-foreground)] mt-1">
                Start a new negotiation to see it here
              </p>
            )}
          </div>
        ) : (
          sorted.map((negotiation) => (
            <NegotiationCard
              key={negotiation.negotiationId}
              negotiation={negotiation}
            />
          ))
        )}
      </div>
    </div>
  );
}
