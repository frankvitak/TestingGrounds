"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface ActiveFiltersProps {
  filters: {
    make: string[] | null;
    model: string[] | null;
    trim: string[] | null;
    body_type: string[] | null;
    fuel_type: string[] | null;
    exterior_color: string[] | null;
    interior_color: string[] | null;
    drivetrain: string[] | null;
    transmission: string[] | null;
    engine: string[] | null;
    powertrain_type: string[] | null;
    year_min: number | null;
    year_max: number | null;
    price_min: number | null;
    price_max: number | null;
    mileage_min: number | null;
    mileage_max: number | null;
    zip: string | null;
  };
  onRemoveMake: (value: string) => void;
  onRemoveModel: (value: string) => void;
  onRemoveTrim: (value: string) => void;
  onRemoveBodyType: (value: string) => void;
  onRemoveFuelType: (value: string) => void;
  onRemoveExteriorColor: (value: string) => void;
  onRemoveInteriorColor: (value: string) => void;
  onRemoveDrivetrain: (value: string) => void;
  onRemoveTransmission: (value: string) => void;
  onRemoveEngine: (value: string) => void;
  onRemovePowertrainType: (value: string) => void;
  onClearYearMin: () => void;
  onClearYearMax: () => void;
  onClearPriceMin: () => void;
  onClearPriceMax: () => void;
  onClearMileageMin: () => void;
  onClearMileageMax: () => void;
  onClearZip: () => void;
  onClearAll: () => void;
  hasActiveFilters: boolean;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function FilterBadge({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <Badge
      className="gap-1 pr-1 text-xs font-normal bg-[#0169ff] text-white hover:bg-[#0169ff]/90"
    >
      {label}
      <button
        onClick={onRemove}
        className="ml-0.5 rounded-full p-0.5 hover:bg-white/20"
        aria-label={`Remove ${label} filter`}
      >
        <X className="size-3" />
      </button>
    </Badge>
  );
}

export function ActiveFilters({
  filters,
  onRemoveMake,
  onRemoveModel,
  onRemoveTrim,
  onRemoveBodyType,
  onRemoveFuelType,
  onRemoveExteriorColor,
  onRemoveInteriorColor,
  onRemoveDrivetrain,
  onRemoveTransmission,
  onRemoveEngine,
  onRemovePowertrainType,
  onClearYearMin,
  onClearYearMax,
  onClearPriceMin,
  onClearPriceMax,
  onClearMileageMin,
  onClearMileageMax,
  onClearZip,
  onClearAll,
  hasActiveFilters,
}: ActiveFiltersProps) {
  if (!hasActiveFilters) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {filters.make?.map((value) => (
        <FilterBadge
          key={`make-${value}`}
          label={value}
          onRemove={() => onRemoveMake(value)}
        />
      ))}
      {filters.model?.map((value) => (
        <FilterBadge
          key={`model-${value}`}
          label={value}
          onRemove={() => onRemoveModel(value)}
        />
      ))}
      {filters.trim?.map((value) => (
        <FilterBadge
          key={`trim-${value}`}
          label={value}
          onRemove={() => onRemoveTrim(value)}
        />
      ))}
      {filters.body_type?.map((value) => (
        <FilterBadge
          key={`body-${value}`}
          label={value}
          onRemove={() => onRemoveBodyType(value)}
        />
      ))}
      {filters.fuel_type?.map((value) => (
        <FilterBadge
          key={`fuel-${value}`}
          label={value}
          onRemove={() => onRemoveFuelType(value)}
        />
      ))}
      {filters.exterior_color?.map((value) => (
        <FilterBadge
          key={`ext-color-${value}`}
          label={`Ext: ${value}`}
          onRemove={() => onRemoveExteriorColor(value)}
        />
      ))}
      {filters.interior_color?.map((value) => (
        <FilterBadge
          key={`int-color-${value}`}
          label={`Int: ${value}`}
          onRemove={() => onRemoveInteriorColor(value)}
        />
      ))}
      {filters.drivetrain?.map((value) => (
        <FilterBadge
          key={`drive-${value}`}
          label={value}
          onRemove={() => onRemoveDrivetrain(value)}
        />
      ))}
      {filters.transmission?.map((value) => (
        <FilterBadge
          key={`trans-${value}`}
          label={value}
          onRemove={() => onRemoveTransmission(value)}
        />
      ))}
      {filters.engine?.map((value) => (
        <FilterBadge
          key={`engine-${value}`}
          label={value}
          onRemove={() => onRemoveEngine(value)}
        />
      ))}
      {filters.powertrain_type?.map((value) => (
        <FilterBadge
          key={`pt-${value}`}
          label={value}
          onRemove={() => onRemovePowertrainType(value)}
        />
      ))}
      {filters.year_min !== null && (
        <FilterBadge
          label={`Year: ${filters.year_min}+`}
          onRemove={onClearYearMin}
        />
      )}
      {filters.year_max !== null && (
        <FilterBadge
          label={`Year: up to ${filters.year_max}`}
          onRemove={onClearYearMax}
        />
      )}
      {filters.price_min !== null && (
        <FilterBadge
          label={`Price: ${formatCurrency(filters.price_min)}+`}
          onRemove={onClearPriceMin}
        />
      )}
      {filters.price_max !== null && (
        <FilterBadge
          label={`Price: up to ${formatCurrency(filters.price_max)}`}
          onRemove={onClearPriceMax}
        />
      )}
      {filters.mileage_min !== null && (
        <FilterBadge
          label={`Mileage: ${formatNumber(filters.mileage_min)}+ mi`}
          onRemove={onClearMileageMin}
        />
      )}
      {filters.mileage_max !== null && (
        <FilterBadge
          label={`Mileage: under ${formatNumber(filters.mileage_max)} mi`}
          onRemove={onClearMileageMax}
        />
      )}
      {filters.zip !== null && (
        <FilterBadge
          label={`Near ${filters.zip}`}
          onRemove={onClearZip}
        />
      )}

      <Button
        variant="ghost"
        size="xs"
        onClick={onClearAll}
        className="text-muted-foreground"
      >
        Clear all
      </Button>
    </div>
  );
}
