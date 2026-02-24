"use client";

import { useCallback, useMemo, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { FacetValue } from "@/types/search";
import { Search, X } from "lucide-react";

// ── Filter Section Wrapper ─────────────────────────────────
// Reusable wrapper for each filter — label + optional clear button

export function FilterSection({
  label,
  onClear,
  headerExtra,
  children,
}: {
  label: string;
  onClear?: () => void;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </Label>
          {headerExtra}
        </div>
        {onClear && (
          <button
            onClick={onClear}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

// ── Selected Chips ─────────────────────────────────────────
// Displays selected values as removable pill chips

export function SelectedChips({
  selected,
  onRemove,
}: {
  selected: string[];
  onRemove: (value: string) => void;
}) {
  if (selected.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mb-2">
      {selected.map((value) => (
        <button
          key={value}
          onClick={() => onRemove(value)}
          className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
        >
          <span className="truncate max-w-[140px]">{value}</span>
          <X className="size-3 shrink-0" />
        </button>
      ))}
    </div>
  );
}

// ── Checkbox Filter List ───────────────────────────────────
// Reusable checkbox list with optional search, facet counts, truncation, and clear

const TRUNCATE_THRESHOLD = 6;

export function CheckboxFilterList({
  label,
  facets,
  selected,
  onChange,
  searchable = false,
  showChips = false,
}: {
  label: string;
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
  searchable?: boolean;
  showChips?: boolean;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const selectedSet = useMemo(
    () => new Set(selected ?? []),
    [selected]
  );

  const filteredFacets = useMemo(() => {
    if (!searchQuery) return facets;
    const q = searchQuery.toLowerCase();
    return facets.filter((f) => f.value.toLowerCase().includes(q));
  }, [facets, searchQuery]);

  // When chips are shown, only display unselected items in the checkbox list.
  // When chips are NOT shown (legacy behavior), selected items float to top.
  const sortedFacets = useMemo(() => {
    if (showChips) {
      return filteredFacets.filter((f) => !selectedSet.has(f.value));
    }
    if (selectedSet.size === 0) return filteredFacets;
    const selectedItems = filteredFacets.filter((f) => selectedSet.has(f.value));
    const unselectedItems = filteredFacets.filter((f) => !selectedSet.has(f.value));
    return [...selectedItems, ...unselectedItems];
  }, [filteredFacets, selectedSet, showChips]);

  // Only truncate when not searching and not expanded
  const shouldTruncate = !searchQuery && !isExpanded && sortedFacets.length > TRUNCATE_THRESHOLD;
  const visibleFacets = shouldTruncate ? sortedFacets.slice(0, TRUNCATE_THRESHOLD) : sortedFacets;
  const hiddenCount = shouldTruncate ? sortedFacets.length - TRUNCATE_THRESHOLD : 0;

  const handleToggle = useCallback(
    (value: string) => {
      const current = selected ?? [];
      if (selectedSet.has(value)) {
        onChange(current.filter((v) => v !== value));
      } else {
        onChange([...current, value]);
      }
    },
    [selected, selectedSet, onChange]
  );

  const handleRemoveChip = useCallback(
    (value: string) => {
      const current = selected ?? [];
      onChange(current.filter((v) => v !== value));
    },
    [selected, onChange]
  );

  const hasSelection = selectedSet.size > 0;

  return (
    <FilterSection
      label={label}
      onClear={hasSelection ? () => onChange([]) : undefined}
    >
      {/* Selected chips displayed above the search box */}
      {showChips && (
        <SelectedChips
          selected={selected ?? []}
          onRemove={handleRemoveChip}
        />
      )}
      {searchable && facets.length > 6 && (
        <div className="relative mb-2">
          <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={`Search ${label.toLowerCase()}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 pl-7 text-xs"
          />
        </div>
      )}
      <div className="flex flex-col gap-1">
        {filteredFacets.length === 0 && (
          <p className="py-2 text-xs text-muted-foreground">
            No options available
          </p>
        )}
        {/* When chips are shown and all filtered items are selected, show a subtle note */}
        {showChips && sortedFacets.length === 0 && filteredFacets.length > 0 && (
          <p className="py-1 text-xs text-muted-foreground">
            All matching options selected
          </p>
        )}
        {visibleFacets.map((facet) => (
          <label
            key={facet.value}
            className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-accent"
          >
            <Checkbox
              checked={selectedSet.has(facet.value)}
              onCheckedChange={() => handleToggle(facet.value)}
            />
            <span className="flex-1 truncate">{facet.value}</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {new Intl.NumberFormat("en-US").format(facet.count)}
            </span>
          </label>
        ))}
        {shouldTruncate && (
          <button
            onClick={() => setIsExpanded(true)}
            className="mt-1 text-left text-xs font-medium text-primary hover:underline"
          >
            Show {hiddenCount} more
          </button>
        )}
        {isExpanded && !searchQuery && sortedFacets.length > TRUNCATE_THRESHOLD && (
          <button
            onClick={() => setIsExpanded(false)}
            className="mt-1 text-left text-xs font-medium text-primary hover:underline"
          >
            Show less
          </button>
        )}
      </div>
    </FilterSection>
  );
}

// ── Range Input ────────────────────────────────────────────
// Reusable min/max range input with label + clear

export function RangeInput({
  label,
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
  minPlaceholder = "Min",
  maxPlaceholder = "Max",
  prefix,
  suffix,
}: {
  label: string;
  minValue: number | null;
  maxValue: number | null;
  onMinChange: (value: number | null) => void;
  onMaxChange: (value: number | null) => void;
  minPlaceholder?: string;
  maxPlaceholder?: string;
  prefix?: string;
  suffix?: string;
}) {
  const hasValue = minValue !== null || maxValue !== null;

  const handleMinBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      const val = e.target.value.replace(/[^0-9]/g, "");
      onMinChange(val ? parseInt(val, 10) : null);
    },
    [onMinChange]
  );

  const handleMaxBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      const val = e.target.value.replace(/[^0-9]/g, "");
      onMaxChange(val ? parseInt(val, 10) : null);
    },
    [onMaxChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        (e.target as HTMLInputElement).blur();
      }
    },
    []
  );

  return (
    <FilterSection
      label={label}
      onClear={
        hasValue
          ? () => {
              onMinChange(null);
              onMaxChange(null);
            }
          : undefined
      }
    >
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          {prefix && (
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
              {prefix}
            </span>
          )}
          <Input
            type="text"
            inputMode="numeric"
            placeholder={minPlaceholder}
            defaultValue={minValue?.toLocaleString("en-US") ?? ""}
            key={`min-${minValue}`}
            onBlur={handleMinBlur}
            onKeyDown={handleKeyDown}
            className={cn("h-8 text-xs", prefix && "pl-6")}
          />
        </div>
        <span className="text-xs text-muted-foreground">to</span>
        <div className="relative flex-1">
          {prefix && (
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
              {prefix}
            </span>
          )}
          <Input
            type="text"
            inputMode="numeric"
            placeholder={maxPlaceholder}
            defaultValue={maxValue?.toLocaleString("en-US") ?? ""}
            key={`max-${maxValue}`}
            onBlur={handleMaxBlur}
            onKeyDown={handleKeyDown}
            className={cn("h-8 text-xs", prefix && "pl-6")}
          />
          {suffix && (
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
              {suffix}
            </span>
          )}
        </div>
      </div>
    </FilterSection>
  );
}

// ── Color Filter ───────────────────────────────────────────
// Reusable color swatch filter with label + clear

const COLOR_MAP: Record<string, string> = {
  Black: "#1a1a1a",
  White: "#f5f5f5",
  Silver: "#c0c0c0",
  Gray: "#808080",
  Red: "#dc2626",
  Blue: "#2563eb",
  Brown: "#92400e",
  Green: "#16a34a",
  Gold: "#ca8a04",
  Beige: "#d4b896",
  Orange: "#ea580c",
  Other: "conic-gradient(from 0deg, #ef4444, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444)",
};

export function ColorFilter({
  label,
  facets,
  selected,
  onChange,
}: {
  label: string;
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
}) {
  const selectedSet = useMemo(
    () => new Set(selected ?? []),
    [selected]
  );

  const handleToggle = useCallback(
    (value: string) => {
      const current = selected ?? [];
      if (selectedSet.has(value)) {
        onChange(current.filter((v) => v !== value));
      } else {
        onChange([...current, value]);
      }
    },
    [selected, selectedSet, onChange]
  );

  const hasSelection = selectedSet.size > 0;

  return (
    <FilterSection
      label={label}
      onClear={hasSelection ? () => onChange([]) : undefined}
    >
      <div className="flex flex-wrap gap-2">
        {facets.map((facet) => {
          const isSelected = selectedSet.has(facet.value);
          const colorValue = COLOR_MAP[facet.value];
          return (
            <button
              key={facet.value}
              onClick={() => handleToggle(facet.value)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-md p-1.5 transition-colors",
                isSelected
                  ? "bg-accent ring-2 ring-primary"
                  : "hover:bg-accent"
              )}
              title={`${facet.value} (${facet.count})`}
            >
              <div
                className="size-6 rounded-full border border-border shadow-sm"
                style={{
                  background: colorValue ?? "#888",
                }}
              />
              <span className="text-[10px] leading-none text-muted-foreground">
                {facet.value}
              </span>
            </button>
          );
        })}
      </div>
    </FilterSection>
  );
}
