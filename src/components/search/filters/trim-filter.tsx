"use client";

// Manages URL param: trim (only visible when make is selected)
// Displays selected trims as removable chips above the search box.

import { CheckboxFilterList } from "./shared";
import type { FacetValue } from "@/types/search";

interface TrimFilterProps {
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
  visible: boolean;
}

export function TrimFilter({ facets, selected, onChange, visible }: TrimFilterProps) {
  if (!visible) return null;

  return (
    <CheckboxFilterList
      label="Trim"
      facets={facets}
      selected={selected}
      onChange={onChange}
      searchable
      showChips
    />
  );
}
