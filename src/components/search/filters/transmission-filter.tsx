"use client";

// Manages URL param: transmission

import { CheckboxFilterList } from "./shared";
import type { FacetValue } from "@/types/search";

interface TransmissionFilterProps {
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
}

export function TransmissionFilter({ facets, selected, onChange }: TransmissionFilterProps) {
  return (
    <CheckboxFilterList
      label="Transmission"
      facets={facets}
      selected={selected}
      onChange={onChange}
    />
  );
}
