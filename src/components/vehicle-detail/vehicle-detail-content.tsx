"use client";

import Link from "next/link";
import { ArrowLeft, MapPin, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PhotoGallery } from "./photo-gallery";
import type { VehicleListing, InventoryType } from "@/types/listing";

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

interface VehicleDetailContentProps {
  vehicle: VehicleListing;
  condition: InventoryType;
}

export function VehicleDetailContent({
  vehicle,
  condition,
}: VehicleDetailContentProps) {
  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim]
    .filter(Boolean)
    .join(" ");

  const specs: { label: string; value: string }[] = [
    { label: "Body Type", value: vehicle.body_type },
    { label: "Exterior Color", value: vehicle.exterior_color },
    { label: "Interior Color", value: vehicle.interior_color },
    { label: "Drivetrain", value: vehicle.drivetrain },
    { label: "Transmission", value: vehicle.transmission },
    { label: "Engine", value: vehicle.engine },
    { label: "Fuel Type", value: vehicle.fuel_type },
    { label: "Powertrain", value: vehicle.powertrain_type },
  ].filter((s) => s.value);

  const badges: { label: string; show: boolean }[] = [
    { label: "Certified", show: vehicle.is_certified },
    { label: "1 Owner", show: vehicle.carfax_1_owner },
    { label: "Clean Title", show: vehicle.carfax_clean_title },
    { label: "In Transit", show: vehicle.in_transit },
  ];

  const visibleBadges = badges.filter((b) => b.show);

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Back navigation */}
      <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
        <Link href="/">
          <ArrowLeft className="mr-1.5 size-4" />
          Back to Search
        </Link>
      </Button>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        {/* Photo gallery — 3/5 width on desktop */}
        <div className="lg:col-span-3">
          <PhotoGallery photos={vehicle.photos} alt={title} vehicleId={vehicle.id} />
        </div>

        {/* Details — 2/5 width on desktop */}
        <div className="space-y-6 lg:col-span-2">
          {/* Title + Price */}
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              {title}
            </h1>
            <p className="mt-1 text-2xl font-extrabold text-primary sm:text-3xl">
              {vehicle.price > 0 ? formatPrice(vehicle.price) : "Contact Dealer"}
            </p>
            {vehicle.mileage > 0 && condition !== "new" && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {formatMileage(vehicle.mileage)}
              </p>
            )}
          </div>

          {/* Badges */}
          {visibleBadges.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {visibleBadges.map((badge) => (
                <Badge key={badge.label} variant="secondary">
                  {badge.label}
                </Badge>
              ))}
            </div>
          )}

          {/* Specs card */}
          {specs.length > 0 && (
            <div className="rounded-2xl border p-4">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Specifications
              </h2>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                {specs.map((spec) => (
                  <div key={spec.label}>
                    <dt className="text-xs text-muted-foreground">
                      {spec.label}
                    </dt>
                    <dd className="text-sm font-medium">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Dealer card */}
          {vehicle.dealer_name && (
            <div className="rounded-2xl border p-4">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Dealer
              </h2>
              <p className="font-semibold">{vehicle.dealer_name}</p>
              {vehicle.city && vehicle.state && (
                <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="size-3.5 shrink-0" />
                  <span>
                    {vehicle.city}, {vehicle.state}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Vehicle History card */}
          <div className="rounded-2xl border p-4">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Vehicle History
            </h2>
            <div className="flex items-center gap-2 text-sm">
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <span className="font-mono text-xs text-muted-foreground">
                VIN: {vehicle.vin}
              </span>
            </div>
            {(vehicle.carfax_1_owner || vehicle.carfax_clean_title) && (
              <div className="mt-2 flex flex-wrap gap-2">
                {vehicle.carfax_1_owner && (
                  <Badge variant="outline">1 Owner Vehicle</Badge>
                )}
                {vehicle.carfax_clean_title && (
                  <Badge variant="outline">Clean Title</Badge>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
