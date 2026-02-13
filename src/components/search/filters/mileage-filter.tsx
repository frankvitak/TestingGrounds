"use client";

// Manages URL params: mileage_min, mileage_max
// Hidden for "new" condition vehicles

import { RangeInput } from "./shared";

interface MileageFilterProps {
  min: number | null;
  max: number | null;
  onMinChange: (value: number | null) => void;
  onMaxChange: (value: number | null) => void;
  visible: boolean;
}

export function MileageFilter({
  min,
  max,
  onMinChange,
  onMaxChange,
  visible,
}: MileageFilterProps) {
  if (!visible) return null;

  return (
    <RangeInput
      label="Mileage"
      minValue={min}
      maxValue={max}
      onMinChange={onMinChange}
      onMaxChange={onMaxChange}
      minPlaceholder="Min"
      maxPlaceholder="Max"
      suffix="mi"
    />
  );
}
