"use client";

// Manages URL param: exterior_color

import { ColorFilter } from "./shared";
import type { FacetValue } from "@/types/search";

interface ExteriorColorFilterProps {
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
}

export function ExteriorColorFilter({ facets, selected, onChange }: ExteriorColorFilterProps) {
  return (
    <ColorFilter
      label="Exterior Color"
      facets={facets}
      selected={selected}
      onChange={onChange}
    />
  );
}
