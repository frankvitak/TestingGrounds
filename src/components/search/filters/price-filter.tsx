"use client";

// Manages URL params: price_min, price_max

import { RangeInput } from "./shared";

interface PriceFilterProps {
  min: number | null;
  max: number | null;
  onMinChange: (value: number | null) => void;
  onMaxChange: (value: number | null) => void;
}

export function PriceFilter({ min, max, onMinChange, onMaxChange }: PriceFilterProps) {
  return (
    <RangeInput
      label="Price"
      minValue={min}
      maxValue={max}
      onMinChange={onMinChange}
      onMaxChange={onMaxChange}
      minPlaceholder="Min"
      maxPlaceholder="Max"
      prefix="$"
    />
  );
}
