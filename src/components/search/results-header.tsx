"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortSelect } from "@/components/search/sort-select";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import type { SortOption } from "@/types/search";
import { SlidersHorizontal } from "lucide-react";

interface ResultsHeaderProps {
  found: number;
  isLoading: boolean;
  sort: string | null;
  condition: string;
  onSortChange: (sort: SortOption) => void;
  onOpenFilters: () => void;
  activeFilterCount: number;
}

export function ResultsHeader({
  found,
  isLoading,
  sort,
  condition,
  onSortChange,
  onOpenFilters,
  activeFilterCount,
}: ResultsHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        {/* Mobile filter button */}
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenFilters}
          className="lg:hidden"
        >
          <SlidersHorizontal className="size-4" />
          Filters
          {activeFilterCount > 0 && (
            <Badge variant="default" className="ml-1 size-5 p-0 text-[10px]">
              {activeFilterCount}
            </Badge>
          )}
        </Button>

        {/* Results count */}
        <p className="text-sm text-muted-foreground">
          {isLoading ? (
            "Searching..."
          ) : (
            <>
              <span className="font-medium text-foreground">
                {new Intl.NumberFormat("en-US").format(found)}
              </span>{" "}
              {found === 1 ? "vehicle" : "vehicles"}
            </>
          )}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <ProToggle />
        <SortSelect value={sort} onChange={onSortChange} condition={condition} />
      </div>
    </div>
  );
}

function ProToggle() {
  const showProData = useFeatureFlags((s) => s.showProData);
  const setFlag = useFeatureFlags((s) => s.setFlag);

  return (
    <button
      onClick={() => setFlag("showProData", !showProData)}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
        showProData
          ? "bg-primary text-primary-foreground"
          : "bg-muted text-muted-foreground"
      }`}
    >
      PRO: {showProData ? "ON" : "OFF"}
    </button>
  );
}
