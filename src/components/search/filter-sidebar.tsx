"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { InventoryType } from "@/types/listing";
import type { FacetValue } from "@/types/search";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

// Individual filter components
import { ConditionToggle } from "./filters/condition-toggle";
import { MakeModelFilter } from "./filters/make-model-filter";
import { TrimFilter } from "./filters/trim-filter";
import { BodyTypeFilter } from "./filters/body-type-filter";
import { PriceFilter } from "./filters/price-filter";
import { YearFilter } from "./filters/year-filter";
import { MileageFilter } from "./filters/mileage-filter";
import { ExteriorColorFilter } from "./filters/exterior-color-filter";
import { InteriorColorFilter } from "./filters/interior-color-filter";
import { FuelTypeFilter } from "./filters/fuel-type-filter";
import { DrivetrainFilter } from "./filters/drivetrain-filter";
import { TransmissionFilter } from "./filters/transmission-filter";
import { EngineFilter } from "./filters/engine-filter";
import { PowertrainFilter } from "./filters/powertrain-filter";
import { ZipRadiusFilter } from "./filters/zip-radius-filter";
import { ReactionFilter, type ReactionFilterValue } from "./filters/reaction-filter";
import { HotTakesButton } from "./hot-takes";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import type { VehicleListing } from "@/types/listing";

// ── Types ──────────────────────────────────────────────────
interface FilterSidebarProps {
  // Filter state
  condition: string;
  make: string[] | null;
  model: string[] | null;
  trim: string[] | null;
  bodyType: string[] | null;
  fuelType: string[] | null;
  exteriorColor: string[] | null;
  interiorColor: string[] | null;
  drivetrain: string[] | null;
  transmission: string[] | null;
  engine: string[] | null;
  powertrainType: string[] | null;
  yearMin: number | null;
  yearMax: number | null;
  priceMin: number | null;
  priceMax: number | null;
  mileageMin: number | null;
  mileageMax: number | null;
  zip: string | null;
  radius: number | null;

  // Facets from API
  facets: Record<string, FacetValue[]> | undefined;

  // Unscoped make facets (not filtered by selected make — allows multi-make selection)
  unscopedMakeFacets: FacetValue[];

  // Setters
  onConditionChange: (condition: InventoryType) => void;
  onMakeChange: (make: string[]) => void;
  onModelChange: (model: string[]) => void;
  onTrimChange: (trim: string[]) => void;
  onBodyTypeChange: (bodyType: string[]) => void;
  onFuelTypeChange: (fuelType: string[]) => void;
  onExteriorColorChange: (exteriorColor: string[]) => void;
  onInteriorColorChange: (interiorColor: string[]) => void;
  onDrivetrainChange: (drivetrain: string[]) => void;
  onTransmissionChange: (transmission: string[]) => void;
  onEngineChange: (engine: string[]) => void;
  onPowertrainTypeChange: (powertrainType: string[]) => void;
  onYearMinChange: (yearMin: number | null) => void;
  onYearMaxChange: (yearMax: number | null) => void;
  onPriceMinChange: (priceMin: number | null) => void;
  onPriceMaxChange: (priceMax: number | null) => void;
  onMileageMinChange: (mileageMin: number | null) => void;
  onMileageMaxChange: (mileageMax: number | null) => void;
  onZipChange: (zip: string | null) => void;
  onRadiusChange: (radius: number | null) => void;
  onClearAll: () => void;

  // Reaction filter (client-side)
  reactionFilter: Set<ReactionFilterValue>;
  onReactionFilterChange: (selected: Set<ReactionFilterValue>) => void;

  // Vehicles for Hot Takes
  hits: VehicleListing[];

  // Helpers
  hasActiveFilters: boolean;
  activeFilterCount: number;

  // Sheet state (mobile)
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// ── Collapsible Filter Group ──────────────────────────────
function FilterGroup({
  label,
  defaultOpen = true,
  children,
}: {
  label: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between py-2 text-sm font-semibold text-foreground hover:text-primary transition-colors"
      >
        {label}
        <ChevronDown
          className={cn(
            "size-4 text-muted-foreground transition-transform duration-200",
            isOpen && "rotate-180"
          )}
        />
      </button>
      {isOpen && (
        <div className="flex flex-col gap-4 pb-2">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Filter Content (shared between desktop sidebar and mobile sheet) ──
function FilterContent({
  condition,
  make,
  model,
  trim,
  bodyType,
  fuelType,
  exteriorColor,
  interiorColor,
  drivetrain,
  transmission,
  engine,
  powertrainType,
  yearMin,
  yearMax,
  priceMin,
  priceMax,
  mileageMin,
  mileageMax,
  zip,
  radius,
  facets,
  unscopedMakeFacets,
  onConditionChange,
  onMakeChange,
  onModelChange,
  onTrimChange,
  onBodyTypeChange,
  onFuelTypeChange,
  onExteriorColorChange,
  onInteriorColorChange,
  onDrivetrainChange,
  onTransmissionChange,
  onEngineChange,
  onPowertrainTypeChange,
  onYearMinChange,
  onYearMaxChange,
  onPriceMinChange,
  onPriceMaxChange,
  onMileageMinChange,
  onMileageMaxChange,
  onZipChange,
  onRadiusChange,
  onClearAll,
  hasActiveFilters,
  reactionFilter,
  onReactionFilterChange,
  hits,
}: Omit<FilterSidebarProps, "isOpen" | "onOpenChange" | "activeFilterCount">) {
  const showMileage = condition !== "new";
  const showTrim = make && make.length > 0;
  const enableLikeDislike = useFeatureFlags((s) => s.enableLikeDislike);

  return (
    <div className="flex flex-col gap-1">
      {/* Reaction filter + Hot Takes (client-side, feature-flagged) */}
      {enableLikeDislike && (
        <>
          <ReactionFilter
            selected={reactionFilter}
            onChange={onReactionFilterChange}
            headerExtra={<HotTakesButton vehicles={hits} />}
          />
          <Separator />
        </>
      )}

      {/* Group 1: Vehicle (always open) */}
      <FilterGroup label="Vehicle" defaultOpen={true}>
        <ConditionToggle value={condition} onChange={onConditionChange} />

        <ZipRadiusFilter
          zip={zip}
          radius={radius}
          onZipChange={onZipChange}
          onRadiusChange={onRadiusChange}
        />

        <MakeModelFilter
          makeFacets={unscopedMakeFacets}
          modelFacets={facets?.model ?? []}
          selectedMake={make}
          selectedModel={model}
          onMakeChange={onMakeChange}
          onModelChange={onModelChange}
        />

        <TrimFilter
          facets={facets?.trim ?? []}
          selected={trim}
          onChange={onTrimChange}
          visible={!!showTrim}
        />

        <BodyTypeFilter
          facets={facets?.body_type ?? []}
          selected={bodyType}
          onChange={onBodyTypeChange}
        />
      </FilterGroup>

      <Separator />

      {/* Group 2: Budget (always open) */}
      <FilterGroup label="Budget" defaultOpen={true}>
        <PriceFilter
          min={priceMin}
          max={priceMax}
          onMinChange={onPriceMinChange}
          onMaxChange={onPriceMaxChange}
        />

        <YearFilter
          min={yearMin}
          max={yearMax}
          onMinChange={onYearMinChange}
          onMaxChange={onYearMaxChange}
        />

        <MileageFilter
          min={mileageMin}
          max={mileageMax}
          onMinChange={onMileageMinChange}
          onMaxChange={onMileageMaxChange}
          visible={showMileage}
        />
      </FilterGroup>

      <Separator />

      {/* Group 3: Colors (collapsed by default) */}
      <FilterGroup label="Colors" defaultOpen={false}>
        <ExteriorColorFilter
          facets={facets?.exterior_color ?? []}
          selected={exteriorColor}
          onChange={onExteriorColorChange}
        />

        <InteriorColorFilter
          facets={facets?.interior_color ?? []}
          selected={interiorColor}
          onChange={onInteriorColorChange}
        />
      </FilterGroup>

      <Separator />

      {/* Group 4: Specs (collapsed by default) */}
      <FilterGroup label="Specs" defaultOpen={false}>
        <FuelTypeFilter
          facets={facets?.fuel_type ?? []}
          selected={fuelType}
          onChange={onFuelTypeChange}
        />

        <DrivetrainFilter
          facets={facets?.drivetrain ?? []}
          selected={drivetrain}
          onChange={onDrivetrainChange}
        />

        <TransmissionFilter
          facets={facets?.transmission ?? []}
          selected={transmission}
          onChange={onTransmissionChange}
        />

        <EngineFilter
          facets={facets?.engine ?? []}
          selected={engine}
          onChange={onEngineChange}
        />

        <PowertrainFilter
          facets={facets?.powertrain_type ?? []}
          selected={powertrainType}
          onChange={onPowertrainTypeChange}
        />
      </FilterGroup>

      {/* Clear All */}
      {hasActiveFilters && (
        <>
          <Separator />
          <Button
            variant="outline"
            size="sm"
            onClick={onClearAll}
            className="w-full"
          >
            <X className="size-4" />
            Clear All Filters
          </Button>
        </>
      )}
    </div>
  );
}

// ── Main Export ─────────────────────────────────────────────
export function FilterSidebar(props: FilterSidebarProps) {
  const { isOpen, onOpenChange, ...filterProps } = props;

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[300px] shrink-0">
        <ScrollArea className="h-full">
          <div className="pr-4 pb-8">
            <h2 className="mb-4 text-sm font-semibold">Filters</h2>
            <FilterContent {...filterProps} />
          </div>
        </ScrollArea>
      </aside>

      {/* Mobile Sheet */}
      <Sheet open={isOpen} onOpenChange={onOpenChange}>
        <SheetContent side="left" className="w-[320px] p-0 sm:max-w-[360px]">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle className="text-base">Filters</SheetTitle>
          </SheetHeader>
          <ScrollArea className="h-[calc(100vh-120px)]">
            <div className="p-4">
              <FilterContent {...filterProps} />
            </div>
          </ScrollArea>
          {/* Sticky "Show Results" button for mobile */}
          <div className="border-t bg-white p-4">
            <Button
              className="w-full"
              onClick={() => onOpenChange(false)}
            >
              Show Results
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
