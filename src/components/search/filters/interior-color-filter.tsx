"use client";

// Manages URL param: interior_color

import { ColorFilter } from "./shared";
import type { FacetValue } from "@/types/search";

interface InteriorColorFilterProps {
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
}

export function InteriorColorFilter({ facets, selected, onChange }: InteriorColorFilterProps) {
  return (
    <ColorFilter
      label="Interior Color"
      facets={facets}
      selected={selected}
      onChange={onChange}
    />
  );
}
