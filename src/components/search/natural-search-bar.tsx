"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";

interface NaturalSearchBarProps {
  filters: Record<string, unknown>;
  query: string | null;
  onQueryChange: (q: string | null) => void;
}

function formatPrice(n: number): string {
  return "$" + n.toLocaleString("en-US");
}

function buildSentence(filters: Record<string, unknown>): string {
  const parts: string[] = [];
  const condition = (filters.condition as string) ?? "used";
  const make = filters.make as string[] | null;
  const model = filters.model as string[] | null;
  const bodyType = filters.body_type as string[] | null;
  const yearMin = filters.year_min as number | null;
  const yearMax = filters.year_max as number | null;
  const priceMin = filters.price_min as number | null;
  const priceMax = filters.price_max as number | null;
  const mileageMin = filters.mileage_min as number | null;
  const mileageMax = filters.mileage_max as number | null;
  const zip = filters.zip as string | null;
  const radius = filters.radius as number | null;
  const drivetrain = filters.drivetrain as string[] | null;
  const fuelType = filters.fuel_type as string[] | null;
  const powertrainType = filters.powertrain_type as string[] | null;
  const exteriorColor = filters.exterior_color as string[] | null;

  // "Show me all"
  parts.push("Show me all");

  // Year range
  if (yearMin && yearMax && yearMin !== yearMax) {
    parts.push(`${yearMin}–${yearMax}`);
  } else if (yearMin && yearMax && yearMin === yearMax) {
    parts.push(`${yearMin}`);
  } else if (yearMin) {
    parts.push(`${yearMin}+`);
  } else if (yearMax) {
    parts.push(`${yearMax} and older`);
  }

  // Condition
  const conditionLabel = condition === "certified" ? "Certified Pre-Owned" : condition.charAt(0).toUpperCase() + condition.slice(1);
  parts.push(conditionLabel);

  // Make
  if (make && make.length > 0) {
    parts.push(make.join(", "));
  }

  // Model
  if (model && model.length > 0) {
    parts.push(model.join(", "));
  }

  // Body type or "cars"
  if (bodyType && bodyType.length > 0) {
    if (bodyType.length === 1) {
      // Use plural form
      const bt = bodyType[0];
      parts.push(bt === "Truck" ? "Trucks" : bt === "Van" ? "Vans" : bt === "SUV" ? "SUVs" : bt + "s");
    } else {
      parts.push(bodyType.join(" & ") + " vehicles");
    }
  } else {
    parts.push("vehicles");
  }

  // Price
  if (priceMin && priceMax) {
    parts.push(`${formatPrice(priceMin)}–${formatPrice(priceMax)}`);
  } else if (priceMax) {
    parts.push(`under ${formatPrice(priceMax)}`);
  } else if (priceMin) {
    parts.push(`over ${formatPrice(priceMin)}`);
  }

  // Mileage
  if (mileageMin && mileageMax) {
    parts.push(`${mileageMin.toLocaleString()}–${mileageMax.toLocaleString()} miles`);
  } else if (mileageMax) {
    parts.push(`under ${mileageMax.toLocaleString()} miles`);
  } else if (mileageMin) {
    parts.push(`over ${mileageMin.toLocaleString()} miles`);
  }

  // Location
  if (zip && radius) {
    parts.push(`${radius} miles from ${zip}`);
  } else if (zip) {
    parts.push(`near ${zip}`);
  }

  // Extra attributes
  const extras: string[] = [];
  if (drivetrain && drivetrain.length > 0) extras.push(drivetrain.join(", "));
  if (fuelType && fuelType.length > 0) extras.push(fuelType.join(", "));
  if (powertrainType && powertrainType.length > 0) extras.push(powertrainType.join(", "));
  if (exteriorColor && exteriorColor.length > 0) extras.push(exteriorColor.join(", ") + " exterior");

  if (extras.length > 0) {
    parts.push("— " + extras.join(", "));
  }

  return parts.join(" ");
}

export function NaturalSearchBar({ filters, query, onQueryChange }: NaturalSearchBarProps) {
  const [inputValue, setInputValue] = useState(query ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  const sentence = useMemo(() => buildSentence(filters), [filters]);

  const hasCustomQuery = !!query;

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = inputValue.trim();
      onQueryChange(trimmed || null);
      inputRef.current?.blur();
    },
    [inputValue, onQueryChange]
  );

  const handleClear = useCallback(() => {
    setInputValue("");
    onQueryChange(null);
    inputRef.current?.blur();
  }, [onQueryChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClear();
      }
    },
    [handleClear]
  );

  // Sync inputValue when query changes externally (e.g. clearFilters)
  const prevQuery = useRef(query);
  if (query !== prevQuery.current) {
    prevQuery.current = query;
    if (!query) {
      setInputValue("");
    }
  }

  return (
    <div className="flex items-center gap-2.5">
      <span
        className="shrink-0 animate-pulse rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white shadow-md shadow-violet-500/30 cursor-default"
        title="Text search requires Typesense query_by configuration and assumes the collection schema supports full-text search on the relevant fields."
      >
        Beta
      </span>
      <form onSubmit={handleSubmit} className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={sentence}
          className="w-full rounded-lg border bg-background py-2.5 pl-10 pr-10 text-sm placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
        {hasCustomQuery && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </form>
    </div>
  );
}
