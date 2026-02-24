"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useSearch } from "@/lib/hooks/use-search";
import { useFacets } from "@/lib/hooks/use-facets";
import { useUIStore } from "@/lib/stores/ui-store";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import { useVehicleReactions } from "@/lib/stores/vehicle-reactions";
import { useVehicleReactionsQuery } from "@/lib/hooks/use-vehicle-reactions";
import type { ReactionFilterValue } from "@/components/search/filters/reaction-filter";
import { ActiveFilters } from "@/components/search/active-filters";
import { FilterSidebar } from "@/components/search/filter-sidebar";
import { Pagination } from "@/components/search/pagination";
import { ResultsHeader } from "@/components/search/results-header";
import { SearchSkeleton } from "@/components/search/search-skeleton";
import { VehicleCard } from "@/components/search/vehicle-card";
import { NaturalSearchBar } from "@/components/search/natural-search-bar";
import { SearchX } from "lucide-react";
import type { InventoryType } from "@/types/listing";

export default function SearchPage() {
  return (
    <Suspense fallback={<SearchPageSkeleton />}>
      <SearchPageContent />
    </Suspense>
  );
}

function SearchPageSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0 mx-auto w-full max-w-[1320px] px-4 pt-6 pb-4 sm:px-6 lg:px-8">
        <h1 className="text-lg font-semibold tracking-tight">Find Your Car</h1>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Browse thousands of vehicles from trusted dealers
        </p>
      </div>
      <div className="flex-1 overflow-y-auto mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <SearchSkeleton />
      </div>
    </div>
  );
}

function SearchPageContent() {
  const { isSignedIn } = useUser();
  const { isMobileFilterOpen, openMobileFilter, closeMobileFilter } = useUIStore();

  const {
    data,
    isLoading,
    filters,
    setCondition,
    setPage,
    setSort,
    setMake,
    setModel,
    setTrim,
    setBodyType,
    setFuelType,
    setExteriorColor,
    setInteriorColor,
    setDrivetrain,
    setTransmission,
    setEngine,
    setPowertrainType,
    setYearMin,
    setYearMax,
    setPriceMin,
    setPriceMax,
    setMileageMin,
    setMileageMax,
    setZip,
    setRadius,
    setQuery,
    clearFilters,
    activeFilterCount,
    hasActiveFilters,
  } = useSearch();

  // Unscoped facets for the make filter (all makes, not filtered by current selection)
  const { facets: unscopedFacets } = useFacets({
    condition: filters.condition ?? "used",
  });

  // Scoped facets for model/trim and other filters (filtered by selected make)
  const { facets } = useFacets({
    condition: filters.condition ?? "used",
    make: filters.make,
  });

  // Remove a single value from an array filter
  const removeMake = useCallback(
    (value: string) => {
      setMake((filters.make ?? []).filter((v) => v !== value));
    },
    [filters.make, setMake]
  );

  const removeModel = useCallback(
    (value: string) => {
      setModel((filters.model ?? []).filter((v) => v !== value));
    },
    [filters.model, setModel]
  );

  const removeTrim = useCallback(
    (value: string) => {
      setTrim((filters.trim ?? []).filter((v) => v !== value));
    },
    [filters.trim, setTrim]
  );

  const removeBodyType = useCallback(
    (value: string) => {
      setBodyType((filters.body_type ?? []).filter((v) => v !== value));
    },
    [filters.body_type, setBodyType]
  );

  const removeFuelType = useCallback(
    (value: string) => {
      setFuelType((filters.fuel_type ?? []).filter((v) => v !== value));
    },
    [filters.fuel_type, setFuelType]
  );

  const removeExteriorColor = useCallback(
    (value: string) => {
      setExteriorColor(
        (filters.exterior_color ?? []).filter((v) => v !== value)
      );
    },
    [filters.exterior_color, setExteriorColor]
  );

  const removeInteriorColor = useCallback(
    (value: string) => {
      setInteriorColor(
        (filters.interior_color ?? []).filter((v) => v !== value)
      );
    },
    [filters.interior_color, setInteriorColor]
  );

  const removeDrivetrain = useCallback(
    (value: string) => {
      setDrivetrain((filters.drivetrain ?? []).filter((v) => v !== value));
    },
    [filters.drivetrain, setDrivetrain]
  );

  const removeTransmission = useCallback(
    (value: string) => {
      setTransmission((filters.transmission ?? []).filter((v) => v !== value));
    },
    [filters.transmission, setTransmission]
  );

  const removeEngine = useCallback(
    (value: string) => {
      setEngine((filters.engine ?? []).filter((v) => v !== value));
    },
    [filters.engine, setEngine]
  );

  const removePowertrainType = useCallback(
    (value: string) => {
      setPowertrainType(
        (filters.powertrain_type ?? []).filter((v) => v !== value)
      );
    },
    [filters.powertrain_type, setPowertrainType]
  );

  // Feature flags
  const enableNaturalSearch = useFeatureFlags((s) => s.enableNaturalSearch);

  // Reaction filter state
  const enableLikeDislike = useFeatureFlags((s) => s.enableLikeDislike);
  useVehicleReactionsQuery();
  const { reactions } = useVehicleReactions();
  const [reactionFilter, setReactionFilter] = useState<Set<ReactionFilterValue>>(
    () => new Set(["liked", "disliked", "new"] as const)
  );

  const found = data?.found ?? 0;
  const rawHits = data?.hits ?? [];
  const totalPages = data?.total_pages ?? 0;
  const currentPage = data?.page ?? filters.page;

  // Client-side reaction filtering — only applies when signed in
  const hits = useMemo(() => {
    if (!isSignedIn || !enableLikeDislike || reactionFilter.size === 3) return rawHits;
    return rawHits.filter((v) => {
      const reaction = reactions[v.id];
      if (!reaction) return reactionFilter.has("new");
      return reactionFilter.has(reaction);
    });
  }, [rawHits, isSignedIn, enableLikeDislike, reactionFilter, reactions]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Page header — fixed above the scrollable area */}
      <div className="shrink-0 mx-auto w-full max-w-[1320px] px-4 pt-6 pb-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <div className="shrink-0">
            <h1 className="text-lg font-semibold tracking-tight">Find Your Car</h1>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Browse thousands of vehicles from trusted dealers
            </p>
          </div>
          {enableNaturalSearch && (
            <div className="flex-1 min-w-0">
              <NaturalSearchBar
                filters={filters}
                query={filters.q ?? null}
                sort={filters.sort ?? null}
                condition={filters.condition ?? "used"}
                reactionFilter={enableLikeDislike ? reactionFilter : undefined}
                onQueryChange={setQuery}
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 gap-8 mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8">
        {/* Sidebar */}
        <FilterSidebar
          condition={filters.condition ?? "used"}
          make={filters.make}
          model={filters.model}
          trim={filters.trim}
          bodyType={filters.body_type}
          fuelType={filters.fuel_type}
          exteriorColor={filters.exterior_color}
          interiorColor={filters.interior_color}
          drivetrain={filters.drivetrain}
          transmission={filters.transmission}
          engine={filters.engine}
          powertrainType={filters.powertrain_type}
          yearMin={filters.year_min}
          yearMax={filters.year_max}
          priceMin={filters.price_min}
          priceMax={filters.price_max}
          mileageMin={filters.mileage_min}
          mileageMax={filters.mileage_max}
          zip={filters.zip}
          radius={filters.radius}
          facets={facets}
          unscopedMakeFacets={unscopedFacets?.make ?? []}
          onConditionChange={setCondition}
          onMakeChange={setMake}
          onModelChange={setModel}
          onTrimChange={setTrim}
          onBodyTypeChange={setBodyType}
          onFuelTypeChange={setFuelType}
          onExteriorColorChange={setExteriorColor}
          onInteriorColorChange={setInteriorColor}
          onDrivetrainChange={setDrivetrain}
          onTransmissionChange={setTransmission}
          onEngineChange={setEngine}
          onPowertrainTypeChange={setPowertrainType}
          onYearMinChange={setYearMin}
          onYearMaxChange={setYearMax}
          onPriceMinChange={setPriceMin}
          onPriceMaxChange={setPriceMax}
          onMileageMinChange={setMileageMin}
          onMileageMaxChange={setMileageMax}
          onZipChange={setZip}
          onRadiusChange={setRadius}
          onClearAll={clearFilters}
          hasActiveFilters={hasActiveFilters}
          activeFilterCount={activeFilterCount}
          reactionFilter={reactionFilter}
          onReactionFilterChange={setReactionFilter}
          isOpen={isMobileFilterOpen}
          onOpenChange={(open) => open ? openMobileFilter() : closeMobileFilter()}
          hits={hits}
        />

        {/* Main content — this is the scrollable area */}
        <div className="min-w-0 flex-1 overflow-y-auto">
          {/* Results header — sticky at top of scroll container */}
          <div className="sticky top-0 z-10 bg-background pb-3">
            <ResultsHeader
              found={found}
              isLoading={isLoading}
              sort={filters.sort}
              condition={filters.condition ?? "used"}
              onSortChange={setSort}
              onOpenFilters={openMobileFilter}
              activeFilterCount={activeFilterCount}
            />

            {/* Active filters */}
            {hasActiveFilters && (
              <div className="mt-3">
                <ActiveFilters
                  filters={filters}
                  onRemoveMake={removeMake}
                  onRemoveModel={removeModel}
                  onRemoveTrim={removeTrim}
                  onRemoveBodyType={removeBodyType}
                  onRemoveFuelType={removeFuelType}
                  onRemoveExteriorColor={removeExteriorColor}
                  onRemoveInteriorColor={removeInteriorColor}
                  onRemoveDrivetrain={removeDrivetrain}
                  onRemoveTransmission={removeTransmission}
                  onRemoveEngine={removeEngine}
                  onRemovePowertrainType={removePowertrainType}
                  onClearYearMin={() => setYearMin(null)}
                  onClearYearMax={() => setYearMax(null)}
                  onClearPriceMin={() => setPriceMin(null)}
                  onClearPriceMax={() => setPriceMax(null)}
                  onClearMileageMin={() => setMileageMin(null)}
                  onClearMileageMax={() => setMileageMax(null)}
                  onClearZip={() => setZip(null)}
                  onClearAll={clearFilters}
                  hasActiveFilters={hasActiveFilters}
                />
              </div>
            )}
          </div>

          {/* Results */}
          <div className="mt-1">
            {isLoading ? (
              <SearchSkeleton />
            ) : hits.length === 0 ? (
              <EmptyState />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {hits.map((vehicle) => (
                    <VehicleCard key={vehicle.id} vehicle={vehicle} condition={filters.condition as InventoryType} />
                  ))}
                </div>
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  found={found}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
      <SearchX className="mb-4 size-12 text-muted-foreground/40" />
      <h3 className="text-lg font-semibold">No vehicles found</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        No vehicles match your filters. Try adjusting your search criteria or
        clearing some filters.
      </p>
    </div>
  );
}
