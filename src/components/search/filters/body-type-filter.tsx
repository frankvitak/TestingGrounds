"use client";

// Manages URL param: body_type

import { CheckboxFilterList } from "./shared";
import type { FacetValue } from "@/types/search";

interface BodyTypeFilterProps {
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
}

export function BodyTypeFilter({ facets, selected, onChange }: BodyTypeFilterProps) {
  return (
    <CheckboxFilterList
      label="Body Type"
      facets={facets}
      selected={selected}
      onChange={onChange}
    />
  );
}
