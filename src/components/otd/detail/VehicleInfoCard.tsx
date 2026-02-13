/**
 * VehicleInfoCard — Vehicle specs grid with VIN copy functionality.
 * No outer card wrapper — the parent provides the card container.
 */
"use client";

import { useState } from "react";
import {
  Copy,
  Check,
  Gauge,
  Palette,
  Settings,
  Fuel,
  Hash,
  Car,
} from "lucide-react";
import { NegotiationDetail } from "@/lib/otd/detail-db";

interface VehicleInfoCardProps {
  detail: NegotiationDetail;
}

export default function VehicleInfoCard({ detail }: VehicleInfoCardProps) {
  const [vinCopied, setVinCopied] = useState(false);

  const handleCopyVin = () => {
    navigator.clipboard.writeText(detail.vin);
    setVinCopied(true);
    setTimeout(() => setVinCopied(false), 2000);
  };

  const specs = [
    { icon: Hash, label: "VIN", value: detail.vin, copyable: true },
    { icon: Gauge, label: "Mileage", value: detail.mileage === 0 ? "New" : `${detail.mileage.toLocaleString()} mi` },
    { icon: Palette, label: "Exterior", value: detail.exteriorColor },
    { icon: Palette, label: "Interior", value: detail.interiorColor },
    { icon: Settings, label: "Transmission", value: detail.transmission },
    { icon: Car, label: "Drivetrain", value: detail.drivetrain },
    { icon: Fuel, label: "Fuel Type", value: detail.fuelType },
    { icon: Hash, label: "Stock #", value: detail.stockNumber },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Specs grid — 2 columns, vertically centered between header and bottom */}
      <div className="flex-1 flex items-center">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
        <h3 className="text-base font-bold text-[var(--foreground)] mb-1 sm:col-span-2 pl-3">
          Specifications
        </h3>
        {specs.map((spec) => {
          const Icon = spec.icon;
          return (
            <div
              key={spec.label}
              className="flex items-start gap-2.5 py-2 px-3 rounded-lg bg-[var(--muted)]/50"
            >
              <Icon className="h-4 w-4 mt-0.5 text-[var(--muted-foreground)] shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-[var(--muted-foreground)] uppercase tracking-wider">
                  {spec.label}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <p className={`text-sm font-medium text-[var(--foreground)] ${spec.copyable ? "font-mono text-xs" : ""} truncate`}>
                    {spec.value}
                  </p>
                  {spec.copyable && (
                    <button
                      onClick={handleCopyVin}
                      className="shrink-0 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                      title="Copy VIN"
                    >
                      {vinCopied ? (
                        <Check className="h-3.5 w-3.5 text-green-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}
