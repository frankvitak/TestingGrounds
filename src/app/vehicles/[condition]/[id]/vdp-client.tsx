"use client";

import Link from "next/link";
import { ArrowLeft, MapPin, Zap, Gauge, Calendar } from "lucide-react";
import { OTDCTAButton } from "@/components/otd-cta-button";

interface Vehicle {
  id: string;
  vin: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  price: number;
  mileage: number;
  photos: string[];
  dealer_name: string;
  dealer_location: string;
  distance: number;
  engine: string;
  transmission: string;
  drivetrain: string;
  fuel_type: string;
  powertrain_type: string;
  exterior_color: string;
  interior_color: string;
  body_type: string;
}

interface VDPClientProps {
  vehicle: Vehicle;
}

export function VDPClient({ vehicle }: VDPClientProps) {
  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`;
  const photo = vehicle.photos[0];

  function formatPrice(price: number): string {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(price);
  }

  function formatMileage(mileage: number): string {
    return `${new Intl.NumberFormat("en-US").format(mileage)} mi`;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header with back button */}
      <div className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to listings
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{title}</span>
          </div>
          <div className="w-20" />
        </div>
      </div>

      {/* Main content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left column - Images and details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Hero image */}
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-muted">
              <img
                src={photo}
                alt={title}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Vehicle details */}
            <div className="rounded-xl border bg-card p-6">
              <h1 className="text-2xl font-bold">{title}</h1>
              <p className="mt-2 text-xl font-bold text-primary">
                {formatPrice(vehicle.price)}
              </p>

              {/* Key specs grid */}
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="flex items-start gap-3">
                  <Gauge className="mt-1 h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Mileage</p>
                    <p className="font-semibold">{formatMileage(vehicle.mileage)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="mt-1 h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Year</p>
                    <p className="font-semibold">{vehicle.year}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Zap className="mt-1 h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Engine</p>
                    <p className="font-semibold text-sm">{vehicle.engine}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-1 h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Distance</p>
                    <p className="font-semibold">{vehicle.distance} mi</p>
                  </div>
                </div>
              </div>

              {/* Specs list */}
              <div className="mt-8 space-y-4 border-t pt-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Transmission</p>
                    <p className="font-semibold">{vehicle.transmission}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Drivetrain</p>
                    <p className="font-semibold">{vehicle.drivetrain}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Fuel Type</p>
                    <p className="font-semibold">{vehicle.fuel_type}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Powertrain</p>
                    <p className="font-semibold">{vehicle.powertrain_type}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Exterior Color</p>
                    <p className="font-semibold">{vehicle.exterior_color}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Interior Color</p>
                    <p className="font-semibold">{vehicle.interior_color}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Body Type</p>
                    <p className="font-semibold">{vehicle.body_type}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">VIN</p>
                    <p className="font-semibold text-sm font-mono">{vehicle.vin}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right column - Dealer info and CTA */}
          <div className="space-y-6">
            {/* Dealer info */}
            <div className="rounded-xl border bg-card p-6">
              <h3 className="font-semibold">Dealer Information</h3>
              <div className="mt-4 space-y-4">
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
                <div>
                  <p className="text-sm text-muted-foreground">Distance</p>
                  <p className="font-semibold">{vehicle.distance} miles away</p>
                </div>
              </div>
            </div>

            {/* CTA Button - unified state management via OTDCTAButton */}
            <OTDCTAButton size="lg" vehicle={vehicle as any} context="vdp" />
          </div>
        </div>
      </div>
    </div>
  );
}
