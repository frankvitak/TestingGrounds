"use client";

import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { OTDCTAButton } from "@/components/otd-cta-button";
import { cn } from "@/lib/utils";
import type { VehicleListing, InventoryType } from "@/types/listing";
import { Car, MapPin, Shield } from "lucide-react";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import { ReactionButtons } from "./reaction-buttons";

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

function CompactTransparencyBadge({ score, grade }: { score: number; grade: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const config =
    grade === "A" ? { shield: "text-green-600", letter: "text-green-950", bar: "bg-green-500" } :
    grade === "B" ? { shield: "text-blue-500", letter: "text-blue-950", bar: "bg-blue-500" } :
    grade === "C" ? { shield: "text-yellow-500", letter: "text-yellow-950", bar: "bg-yellow-500" } :
    { shield: "text-orange-500", letter: "text-orange-950", bar: "bg-orange-500" };

  const breakdown = [
    { label: "Price Transparency", value: 85 },
    { label: "Listing Accuracy", value: 78 },
    { label: "Fee Disclosure", value: 80 },
    { label: "Responsiveness", value: 84 },
  ];

  return (
    <>
      <div
        ref={ref}
        className="relative flex items-center justify-center w-10 h-10 cursor-default shrink-0"
        onMouseEnter={() => {
          const rect = ref.current?.getBoundingClientRect();
          if (rect) setPos({ x: rect.left + rect.width / 2, y: rect.top });
        }}
        onMouseLeave={() => setPos(null)}
      >
        <Shield className={`w-10 h-10 ${config.shield} fill-current`} />
        <span className={`absolute text-base font-bold ${config.letter} drop-shadow-sm`} style={{ marginTop: '2px' }}>
          {grade}
        </span>
      </div>
      {pos &&
        createPortal(
          <div
            className="fixed z-[9999] pointer-events-none w-52 rounded-lg border bg-card p-3 shadow-lg"
            style={{ left: pos.x, top: pos.y, transform: "translate(-50%, -100%) translateY(-8px)" }}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-foreground">Transparency Score</span>
              <span className="text-sm font-bold text-foreground">{score}/100</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {breakdown.map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-[10px] text-muted-foreground mb-0.5">
                    <span>{item.label}</span>
                    <span className="font-medium">{item.value}</span>
                  </div>
                  <div className="h-1 rounded-full bg-muted">
                    <div className={`h-1 rounded-full ${config.bar}`} style={{ width: `${item.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>,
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
