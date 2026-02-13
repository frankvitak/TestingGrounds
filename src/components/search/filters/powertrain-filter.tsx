"use client";

// Manages URL param: powertrain_type (Electric, Hybrid, Plug-In Hybrid, etc.)

import { CheckboxFilterList } from "./shared";
import type { FacetValue } from "@/types/search";

interface PowertrainFilterProps {
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
}

export function PowertrainFilter({ facets, selected, onChange }: PowertrainFilterProps) {
  return (
    <CheckboxFilterList
      label="Powertrain"
      facets={facets}
      selected={selected}
      onChange={onChange}
    />
  );
}
