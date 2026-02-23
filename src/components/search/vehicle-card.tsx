"use client";

import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { OTDCTAButton } from "@/components/otd-cta-button";
import { cn } from "@/lib/utils";
import type { VehicleListing, InventoryType } from "@/types/listing";
import { Car, MapPin } from "lucide-react";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import { ReactionButtons } from "./reaction-buttons";
import { CompactTransparencyBadge } from "@/components/transparency-score";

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

function DistancePin({ distance }: { distance?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  if (distance === undefined) {
    return <MapPin className="size-3.5 shrink-0" />;
  }

  return (
    <>
      <span
        ref={ref}
        className="shrink-0 cursor-default"
        onMouseEnter={() => {
          const rect = ref.current?.getBoundingClientRect();
          if (rect) setPos({ x: rect.left + rect.width / 2, y: rect.top });
        }}
        onMouseLeave={() => setPos(null)}
      >
        <MapPin className="size-3.5" />
      </span>
      {pos &&
        createPortal(
          <span
            className="fixed z-[9999] pointer-events-none whitespace-nowrap rounded bg-foreground px-2 py-1 text-[10px] font-medium text-background"
            style={{ left: pos.x, top: pos.y, transform: "translate(-50%, -100%) translateY(-6px)" }}
          >
            {distance} mi away
          </span>,
          document.body
        )}
    </>
  );
}


export function VehicleCard({ vehicle, condition, className }: VehicleCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const enableLikeDislike = useFeatureFlags((s) => s.enableLikeDislike);

  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim]
    .filter(Boolean)
    .join(" ");

  const showFallback = !vehicle.photo_url || imgFailed;

  return (
    <div
      className={cn(
        "group flex flex-col rounded-2xl border border-border bg-card text-card-foreground shadow-sm transition-all duration-300 hover:border-primary hover:shadow-md",
        className
      )}
    >
      {/* Image area */}
      <div className="relative aspect-[16/9] overflow-hidden rounded-t-2xl bg-muted">
        <Link
          href={`/vehicles/${condition}/${vehicle.id}`}
          className="block h-full w-full"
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
        {enableLikeDislike && <ReactionButtons vehicleId={vehicle.id} />}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        {/* Title */}
        <Link href={`/vehicles/${condition}/${vehicle.id}`}>
          <h3 className="line-clamp-1 text-lg font-bold leading-tight sm:text-xl hover:text-primary transition-colors">
            {title}
          </h3>
        </Link>

        {/* Price + Mileage row */}
        <div className="flex items-baseline justify-between rounded-xl bg-[#f8f8f8] px-3 py-2">
          <span className="text-xl font-extrabold text-primary sm:text-2xl">
            {vehicle.price > 0 ? formatPrice(vehicle.price) : "Contact Dealer"}
          </span>
          {vehicle.mileage > 0 && (
            <span className="text-sm text-muted-foreground">
              {formatMileage(vehicle.mileage)}
            </span>
          )}
        </div>

        {/* Location + Dealer + Transparency */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5 min-w-0">
            {vehicle.dealer_name && (
              <p className="line-clamp-1 text-sm font-medium text-foreground">
                {vehicle.dealer_name}
              </p>
            )}
            {vehicle.city && vehicle.state && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <DistancePin distance={vehicle.distance} />
                <span>
                  {vehicle.city}, {vehicle.state}
                </span>
              </div>
            )}
          </div>
          <CompactTransparencyBadge score={82} grade="B" />
        </div>

        {/* CTA Button */}
        <div className="mt-auto pt-2">
          <OTDCTAButton
            vehicle={vehicle}
            size="sm"
          />
        </div>
      </div>
    </div>
  );
}
