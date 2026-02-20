"use client";

import { useEffect, useState } from "react";
import { Clock, DollarSign, MapPin } from "lucide-react";
import { useOTDStore } from "@/lib/stores/otd-store";
import { useNegotiationsQuery } from "@/lib/hooks/use-negotiations";
import { Button } from "@/components/ui/button";

// Mock vehicle data
const MOCK_VEHICLES: Record<string, any> = {
  "5UXCR6C0XL9C83712": {
    year: 2024,
    make: "BMW",
    model: "X5",
    trim: "xDrive40i",
    price: 45900,
    mileage: 12450,
    photos: ["https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=1200&h=800&fit=crop"],
    dealer_name: "Premium Motors",
    dealer_location: "San Francisco, CA",
  },
  "1G1YB2D48R5678901": {
    year: 2023,
    make: "Chevrolet",
    model: "Corvette",
    trim: "Stingray",
    price: 68995,
    mileage: 8234,
    photos: ["https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&h=800&fit=crop"],
    dealer_name: "Sports Car Center",
    dealer_location: "Los Angeles, CA",
  },
  "4T1BF1FK5FU123456": {
    year: 2024,
    make: "Toyota",
    model: "Camry",
    trim: "SE",
    price: 28500,
    mileage: 5230,
    photos: ["https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=1200&h=800&fit=crop"],
    dealer_name: "Toyota of Downtown",
    dealer_location: "Oakland, CA",
  },
};

interface DetailClientProps {
  negotiationId: string;
}

export function DetailClient({ negotiationId }: DetailClientProps) {
  useNegotiationsQuery();
  const { negotiations } = useOTDStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return <div className="text-center py-12">Loading...</div>;
  }

  // Find negotiation
  const negotiation = Object.values(negotiations).find(
    (neg) => neg.negotiationId === negotiationId
  );

  if (!negotiation) {
    return (
      <div className="rounded-xl border p-8 text-center">
        <p className="text-muted-foreground">Negotiation not found</p>
      </div>
    );
  }

  const vehicle = MOCK_VEHICLES[negotiation.vin];
  if (!vehicle) {
    return (
      <div className="rounded-xl border p-8 text-center">
        <p className="text-muted-foreground">Vehicle data not found</p>
      </div>
    );
  }

  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`;

  function formatPrice(price: number): string {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(price);
  }

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-muted">
        <img
          src={vehicle.photos[0]}
          alt={title}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Vehicle Info */}
          <div className="rounded-xl border bg-card p-6">
            <h1 className="text-3xl font-bold">{title}</h1>
            <p className="text-2xl font-bold text-primary mt-2">
              {formatPrice(vehicle.price)}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Mileage</p>
                <p className="font-semibold">
                  {new Intl.NumberFormat("en-US").format(vehicle.mileage)} mi
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Year</p>
                <p className="font-semibold">{vehicle.year}</p>
              </div>
            </div>
          </div>

          {/* Negotiation Status */}
          <div className="rounded-xl border bg-card p-6">
            <h2 className="font-semibold text-lg mb-4">Negotiation Status</h2>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-lg bg-muted">
                {negotiation.status === "pending" ? (
                  <>
                    <Clock className="h-5 w-5 text-amber-500" />
                    <div>
                      <p className="font-semibold">Waiting for Dealer Response</p>
                      <p className="text-sm text-muted-foreground">
                        Our AI agent is negotiating with the dealer
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <DollarSign className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-semibold">Offer Received!</p>
                      <p className="text-lg font-bold text-green-600">
                        {formatPrice(negotiation.lowestOtdPrice || 0)}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {negotiation.status === "has_otd" && (
                <Button className="w-full bg-green-600 hover:bg-green-700">
                  Accept Offer
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Dealer Info */}
          <div className="rounded-xl border bg-card p-6">
            <h3 className="font-semibold mb-4">Dealer Information</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Dealer</p>
                <p className="font-semibold">{vehicle.dealer_name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Location</p>
                <p className="font-semibold flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  {vehicle.dealer_location}
                </p>
              </div>
            </div>
          </div>

          {/* VIN */}
          <div className="rounded-xl border bg-card p-6">
            <p className="text-sm text-muted-foreground">VIN</p>
            <p className="font-mono text-sm font-semibold break-all">
              {negotiation.vin}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
