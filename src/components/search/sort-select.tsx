"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SortOption } from "@/types/search";

const SORT_OPTIONS: { value: SortOption; label: string; conditions?: string[] }[] = [
  { value: "price_asc", label: "Price: Low to High", conditions: ["used", "certified"] },
  { value: "price_desc", label: "Price: High to Low", conditions: ["used", "certified"] },
  { value: "msrp_asc", label: "MSRP: Low to High", conditions: ["new"] },
  { value: "msrp_desc", label: "MSRP: High to Low", conditions: ["new"] },
  { value: "year_desc", label: "Year: Newest" },
  { value: "year_asc", label: "Year: Oldest" },
  { value: "mileage_asc", label: "Mileage: Lowest", conditions: ["used", "certified"] },
  { value: "dos_active_asc", label: "Days on Site: Newest" },
  { value: "dos_active_desc", label: "Days on Site: Oldest" },
];

interface SortSelectProps {
  value: string | null;
  onChange: (value: SortOption) => void;
  condition?: string;
}

export function SortSelect({ value, onChange, condition }: SortSelectProps) {
  // Filter sort options based on current condition
  const visibleOptions = SORT_OPTIONS.filter((opt) => {
    if (!opt.conditions) return true;
    return condition ? opt.conditions.includes(condition) : true;
  });

  return (
    <Select
      value={value ?? undefined}
      onValueChange={(v) => onChange(v as SortOption)}
    >
      <SelectTrigger className="w-[200px]" size="sm">
        <SelectValue placeholder="Sort by" />
      </SelectTrigger>
      <SelectContent>
        {visibleOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
