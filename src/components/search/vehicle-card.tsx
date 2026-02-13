"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { OTDCTAButton } from "@/components/otd-cta-button";
import { cn } from "@/lib/utils";
import type { VehicleListing, InventoryType } from "@/types/listing";
import { Car, MapPin } from "lucide-react";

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

interface VehicleCardProps {
  vehicle: VehicleListing;
  condition: InventoryType;
  className?: string;
}

export function VehicleCard({ vehicle, condition, className }: VehicleCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim]
    .filter(Boolean)
    .join(" ");

  const showFallback = !vehicle.photo_url || imgFailed;

  return (
    <div
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm transition-all duration-300 hover:border-primary hover:shadow-md",
        className
      )}
    >
      {/* Image - clickable link */}
      <Link
        href={`/vehicles/${condition}/${vehicle.id}`}
        className="relative aspect-[16/9] overflow-hidden bg-muted"
      >
        {showFallback ? (
          <div className="flex h-full w-full items-center justify-center bg-muted">
            <Car className="size-12 text-muted-foreground/40" />
          </div>
        ) : (
          <img
            src={vehicle.photo_url}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        )}
        {vehicle.is_certified && (
          <Badge className="absolute top-2 left-2" variant="secondary">
            Certified
          </Badge>
        )}
      </Link>

      {/* Content */}
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        {/* Title */}
        <Link href={`/vehicles/${condition}/${vehicle.id}`}>
          <h3 className="line-clamp-1 text-base font-bold leading-tight sm:text-lg hover:text-primary transition-colors">
            {title}
          </h3>
        </Link>

        {/* Price + Mileage row */}
        <div className="flex items-baseline justify-between rounded-xl bg-[#f8f8f8] px-3 py-2">
          <span className="text-lg font-extrabold text-primary sm:text-xl">
            {vehicle.price > 0 ? formatPrice(vehicle.price) : "Contact Dealer"}
          </span>
          {vehicle.mileage > 0 && (
            <span className="text-xs text-muted-foreground sm:text-sm">
              {formatMileage(vehicle.mileage)}
            </span>
          )}
        </div>

        {/* Location + Dealer */}
        <div className="flex flex-col gap-0.5">
          {vehicle.city && vehicle.state && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="size-3 shrink-0" />
              <span>
                {vehicle.city}, {vehicle.state}
              </span>
            </div>
          )}
          {vehicle.dealer_name && (
            <p className="line-clamp-1 text-xs text-muted-foreground">
              {vehicle.dealer_name}
            </p>
          )}
        </div>

        {/* CTA Button */}
        <div className="mt-auto pt-2">
          <OTDCTAButton
            vehicle={vehicle}
            size="sm"
            onClick={() => {
              // Will add modal functionality later
              console.log("Get OTD clicked for", vehicle.id);
            }}
          />
        </div>
      </div>
    </div>
  );
}
