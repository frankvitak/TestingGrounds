"use client";

// Manages URL params: zip, radius
// Geocoding (zip → lat/lng) is handled in useSearch hook

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FilterSection } from "./shared";
import { MapPin } from "lucide-react";
import { useState, useCallback, useRef, useEffect } from "react";

const RADIUS_OPTIONS = [
  { value: "10", label: "10 mi" },
  { value: "25", label: "25 mi" },
  { value: "50", label: "50 mi" },
  { value: "100", label: "100 mi" },
  { value: "250", label: "250 mi" },
  { value: "500", label: "Any" },
];

interface ZipRadiusFilterProps {
  zip: string | null;
  radius: number | null;
  onZipChange: (zip: string | null) => void;
  onRadiusChange: (radius: number | null) => void;
}

export function ZipRadiusFilter({
  zip,
  radius,
  onZipChange,
  onRadiusChange,
}: ZipRadiusFilterProps) {
  // Local state for the zip input so we only commit on blur or 5 digits
  const [localZip, setLocalZip] = useState(zip ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync external changes (e.g. clearFilters) to local state
  useEffect(() => {
    setLocalZip(zip ?? "");
  }, [zip]);

  const commitZip = useCallback(
    (value: string) => {
      if (/^\d{5}$/.test(value)) {
        onZipChange(value);
      } else if (value === "") {
        onZipChange(null);
      }
    },
    [onZipChange],
  );

  const handleZipInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      // Only allow digits
      const value = e.target.value.replace(/\D/g, "").slice(0, 5);
      setLocalZip(value);

      // Clear any pending debounce
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      // Auto-commit when 5 digits are entered
      if (value.length === 5) {
        debounceRef.current = setTimeout(() => commitZip(value), 300);
      } else if (value === "") {
        onZipChange(null);
      }
    },
    [commitZip, onZipChange],
  );

  const handleZipBlur = useCallback(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    commitZip(localZip);
  }, [commitZip, localZip]);

  const handleRadiusChange = useCallback(
    (value: string) => {
      onRadiusChange(Number(value));
    },
    [onRadiusChange],
  );

  return (
    <FilterSection label="Location">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[120px]">
          <MapPin className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            inputMode="numeric"
            placeholder="ZIP Code"
            className="h-8 pl-7 text-xs"
            maxLength={5}
            value={localZip}
            onChange={handleZipInput}
            onBlur={handleZipBlur}
            autoComplete="new-password"
            name="zipfilter_nofill"
            data-form-type="other"
            data-lpignore="true"
          />
        </div>
        <Select
          value={String(radius ?? 50)}
          onValueChange={handleRadiusChange}
        >
          <SelectTrigger className="h-8 w-[90px] text-xs" size="sm">
            <SelectValue placeholder="Radius" />
          </SelectTrigger>
          <SelectContent>
            {RADIUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </FilterSection>
  );
}
