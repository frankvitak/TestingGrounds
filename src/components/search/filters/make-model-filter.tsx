"use client";

// Manages URL params: make, model (cascading: changing make clears model)
// Displays selected makes/models as removable chips above each search box.
// Model list is always flat and alphabetical — make context is clear from chips.

import { CheckboxFilterList } from "./shared";
import { Separator } from "@/components/ui/separator";
import type { FacetValue } from "@/types/search";

interface MakeModelFilterProps {
  makeFacets: FacetValue[];
  modelFacets: FacetValue[];
  selectedMake: string[] | null;
  selectedModel: string[] | null;
  onMakeChange: (values: string[]) => void;
  onModelChange: (values: string[]) => void;
}

export function MakeModelFilter({
  makeFacets,
  modelFacets,
  selectedMake,
  selectedModel,
  onMakeChange,
  onModelChange,
}: MakeModelFilterProps) {
  const showModel = selectedMake && selectedMake.length > 0;

  return (
    <>
      <CheckboxFilterList
        label="Make"
        facets={makeFacets}
        selected={selectedMake}
        onChange={onMakeChange}
        searchable
        showChips
      />

      {showModel && (
        <>
          <Separator />
          <CheckboxFilterList
            label="Model"
            facets={modelFacets}
            selected={selectedModel}
            onChange={onModelChange}
            searchable
            showChips
          />
        </>
      )}
    </>
  );
}
