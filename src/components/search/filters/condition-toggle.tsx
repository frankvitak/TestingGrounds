"use client";

// Manages URL param: condition (new | used | certified)

import { cn } from "@/lib/utils";
import type { InventoryType } from "@/types/listing";

const CONDITIONS: { value: InventoryType; label: string }[] = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "certified", label: "Certified" },
];

interface ConditionToggleProps {
  value: string;
  onChange: (v: InventoryType) => void;
}

export function ConditionToggle({ value, onChange }: ConditionToggleProps) {
  return (
    <div className="flex rounded-lg border bg-muted p-1">
      {CONDITIONS.map((c) => (
        <button
          key={c.value}
          onClick={() => onChange(c.value)}
          className={cn(
            "flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            value === c.value
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}
