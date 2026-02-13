"use client";

// Manages URL param: fuel_type

import { CheckboxFilterList } from "./shared";
import type { FacetValue } from "@/types/search";

interface FuelTypeFilterProps {
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
}

export function FuelTypeFilter({ facets, selected, onChange }: FuelTypeFilterProps) {
  return (
    <CheckboxFilterList
      label="Fuel Type"
      facets={facets}
      selected={selected}
      onChange={onChange}
    />
  );
}
