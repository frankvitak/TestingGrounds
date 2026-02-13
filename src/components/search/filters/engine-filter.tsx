"use client";

// Manages URL param: engine (dynamic values from facets)

import { CheckboxFilterList } from "./shared";
import type { FacetValue } from "@/types/search";

interface EngineFilterProps {
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
}

export function EngineFilter({ facets, selected, onChange }: EngineFilterProps) {
  return (
    <CheckboxFilterList
      label="Engine"
      facets={facets}
      selected={selected}
      onChange={onChange}
      searchable
    />
  );
}
