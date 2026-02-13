"use client";

// Manages URL params: year_min, year_max

import { RangeInput } from "./shared";

interface YearFilterProps {
  min: number | null;
  max: number | null;
  onMinChange: (value: number | null) => void;
  onMaxChange: (value: number | null) => void;
}

export function YearFilter({ min, max, onMinChange, onMaxChange }: YearFilterProps) {
  return (
    <RangeInput
      label="Year"
      minValue={min}
      maxValue={max}
      onMinChange={onMinChange}
      onMaxChange={onMaxChange}
      minPlaceholder="From"
      maxPlaceholder="To"
    />
  );
}
