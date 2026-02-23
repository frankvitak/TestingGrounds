"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useOTDStore } from "@/lib/stores/otd-store";
import { useNegotiationsQuery } from "@/lib/hooks/use-negotiations";
import { CompactTransparencyBadge, getDealerTransparency } from "@/components/transparency-score";

// Mock vehicle data for lookup
const MOCK_VEHICLES: Record<string, any> = {
  "5UXCR6C0XL9C83712": {
    id: "mock-001",
    year: 2024,
    make: "BMW",
    model: "X5",
    trim: "xDrive40i",
    price: 45900,
    mileage: 12450,
    photos: [
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=400&h=300&fit=crop",
    ],
    dealer_name: "Premium Motors",
  },
  "1G1YB2D48R5678901": {
    id: "mock-002",
    year: 2023,
    make: "Chevrolet",
    model: "Corvette",
    trim: "Stingray",
    price: 68995,
    mileage: 8234,
    photos: [
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=400&h=300&fit=crop",
    ],
    dealer_name: "Sports Car Center",
  },
  "4T1BF1FK5FU123456": {
    id: "mock-003",
    year: 2024,
    make: "Toyota",
    model: "Camry",
    trim: "SE",
    price: 28500,
    mileage: 5230,
    photos: [
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=400&h=300&fit=crop",
    ],
    dealer_name: "Toyota of Downtown",
  },
  "1HGCV1F34PA012345": {
    id: "mock-004",
    year: 2024,
    make: "Honda",
    model: "Accord",
    trim: "Sport",
    price: 31200,
    mileage: 4125,
    photos: [
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=400&h=300&fit=crop",
    ],
    dealer_name: "Honda World",
  },
  "JM3KFBCM5R0234567": {
    id: "mock-005",
    year: 2023,
    make: "Mazda",
    model: "CX-5",
    trim: "Turbo",
    price: 34990,
    mileage: 18750,
    photos: [
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=400&h=300&fit=crop",
    ],
    dealer_name: "Mazda City Motors",
  },
  "4S4BTANC4R3345678": {
    id: "mock-006",
    year: 2023,
    make: "Subaru",
    model: "Outback",
    trim: "Limited",
    price: 38200,
    mileage: 22100,
    photos: [
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=400&h=300&fit=crop",
    ],
    dealer_name: "Subaru of Lakewood",
  },
};

export function DashboardClient() {
  useNegotiationsQuery();
  const { negotiations } = useOTDStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return <div className="text-center py-12">Loading...</div>;
  }

  const negotiationsList = Object.values(negotiations);

  if (negotiationsList.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="text-muted-foreground">
          No active negotiations yet. Start by requesting an OTD on a vehicle!
        </p>
      </div>
    );
  }

  function formatPrice(price: number): string {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(price);
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Active Negotiations</h2>
      <div className="grid gap-4">
        {negotiationsList.map((neg) => {
          const vehicle = MOCK_VEHICLES[neg.vin];
          if (!vehicle) return null;

          const title = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;

          return (
            <Link
              key={neg.negotiationId}
              href={`/otd/${neg.negotiationId}`}
              className="flex gap-4 rounded-xl border p-4 hover:border-primary hover:shadow-md transition-all"
            >
              <img
                src={vehicle.photos[0]}
                alt={title}
                className="h-24 w-32 rounded object-cover"
              />
              <div className="flex-1">
                <h3 className="font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{vehicle.trim}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <CompactTransparencyBadge score={getDealerTransparency(vehicle.dealer_name).score} grade={getDealerTransparency(vehicle.dealer_name).grade} size="sm" />
                  <span className="text-xs text-muted-foreground">{vehicle.dealer_name}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-primary font-bold">
                    {formatPrice(vehicle.price)}
                  </span>
                  <span className="text-sm px-2 py-1 rounded bg-blue-50 text-blue-700">
                    {neg.status === "pending" ? "⏳ Waiting" : "✅ Offer Received"}
                  </span>
                </div>
                {neg.lowestOtdPrice && (
                  <p className="text-sm text-green-600 font-semibold mt-1">
                    Best OTD: {formatPrice(neg.lowestOtdPrice)}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
