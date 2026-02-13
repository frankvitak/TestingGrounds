"use client";

// Manages URL param: drivetrain

import { CheckboxFilterList } from "./shared";
import type { FacetValue } from "@/types/search";

interface DrivetrainFilterProps {
  facets: FacetValue[];
  selected: string[] | null;
  onChange: (values: string[]) => void;
}

export function DrivetrainFilter({ facets, selected, onChange }: DrivetrainFilterProps) {
  return (
    <CheckboxFilterList
      label="Drivetrain"
      facets={facets}
      selected={selected}
      onChange={onChange}
    />
  );
}
