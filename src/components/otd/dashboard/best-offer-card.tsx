"use client";

import { Trophy } from "lucide-react";
import Link from "next/link";
import { useOTDStore } from "@/lib/stores/otd-store";
import { useNegotiationsQuery } from "@/lib/hooks/use-negotiations";
import { useEffect, useState } from "react";

const MOCK_VEHICLES: Record<string, any> = {
  "5UXCR6C0XL9C83712": { year: 2024, make: "BMW", model: "X5", trim: "xDrive40i", dealer: "Premium Motors" },
  "1G1YB2D48R5678901": { year: 2023, make: "Chevrolet", model: "Corvette", trim: "Stingray", dealer: "Sports Car Center" },
  "4T1BF1FK5FU123456": { year: 2024, make: "Toyota", model: "Camry", trim: "SE", dealer: "Toyota of Downtown" },
};

export default function BestOfferCard() {
  useNegotiationsQuery();
  const { negotiations } = useOTDStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated) return null;

  // Find negotiation with best OTD price
  const bestNeg = Object.values(negotiations).find(
    (neg) => neg.status === "has_otd" && neg.lowestOtdPrice
  );

  if (!bestNeg) {
    return (
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="h-5 w-5 text-muted-foreground" />
          <h3 className="font-semibold text-foreground">Best Offer</h3>
        </div>
        <p className="text-muted-foreground">
          No OTD offers received yet. Your AI agent is working on it!
        </p>
      </div>
    );
  }

  const vehicle = MOCK_VEHICLES[bestNeg.vin];
  if (!vehicle) return null;

  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 p-6 shadow-sm">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Trophy className="h-5 w-5 text-blue-600" />
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">
              Best Offer
            </span>
          </div>
          <p className="text-4xl font-extrabold text-blue-900 mt-2">
            {formatter.format(bestNeg.lowestOtdPrice!)}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Out-The-Door Price
          </p>
        </div>
        <div className="text-right">
          <p className="font-semibold text-foreground">
            {vehicle.year} {vehicle.make} {vehicle.model} {vehicle.trim}
          </p>
          <p className="text-sm text-muted-foreground">
            {vehicle.dealer}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {new Date().toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          <Link
            href={`/otd/${bestNeg.negotiationId}`}
            className="mt-2 inline-block text-sm font-medium text-blue-600 hover:underline"
          >
            View Details →
          </Link>
        </div>
      </div>
    </div>
  );
}
