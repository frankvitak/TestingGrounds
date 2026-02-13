/**
 * Bidirectional normalization maps for Typesense field values.
 *
 * - `toDisplay`: maps raw Typesense values → user-facing display labels
 * - `toTypesense`: maps display labels → array of raw Typesense values (for filter expansion)
 */

// ── Body Types ──────────────────────────────────────────────
export const bodyTypeToDisplay: Record<string, string> = {
  Pickup: "Truck",
  "Cargo Van": "Van",
  Van: "Van",
  SUV: "SUV",
  Sedan: "Sedan",
  Minivan: "Minivan",
  Wagon: "Wagon",
  Coupe: "Coupe",
  Convertible: "Convertible",
  Hatchback: "Hatchback",
};

export const bodyTypeToTypesense: Record<string, string[]> = {
  Truck: ["Pickup"],
  Van: ["Van", "Cargo Van"],
  SUV: ["SUV"],
  Sedan: ["Sedan"],
  Minivan: ["Minivan"],
  Wagon: ["Wagon"],
  Coupe: ["Coupe"],
  Convertible: ["Convertible"],
  Hatchback: ["Hatchback"],
};

// ── Fuel Types ──────────────────────────────────────────────
export const fuelTypeToDisplay: Record<string, string> = {
  Unleaded: "Gasoline",
  "Premium Unleaded": "Gasoline",
  E85: "Gasoline",
  "Flex Fuel": "Gasoline",
  "Regular Unleaded": "Gasoline",
  Diesel: "Diesel",
  Biodiesel: "Diesel",
  Electric: "Electric",
  Hybrid: "Hybrid",
};

export const fuelTypeToTypesense: Record<string, string[]> = {
  Gasoline: ["Unleaded", "Premium Unleaded", "E85", "Flex Fuel", "Regular Unleaded"],
  Diesel: ["Diesel", "Biodiesel"],
  Electric: ["Electric"],
  Hybrid: ["Hybrid"],
};

// ── Exterior Colors ─────────────────────────────────────────
const standardExteriorColors = [
  "Black", "White", "Silver", "Gray", "Red", "Blue",
  "Brown", "Green", "Gold", "Beige", "Orange",
];
const otherExteriorColors = ["Pink", "Purple", "Yellow"];

export const exteriorColorToDisplay: Record<string, string> = {};
for (const c of standardExteriorColors) exteriorColorToDisplay[c] = c;
for (const c of otherExteriorColors) exteriorColorToDisplay[c] = "Other";

export const exteriorColorToTypesense: Record<string, string[]> = {
  Other: otherExteriorColors,
};
for (const c of standardExteriorColors) {
  exteriorColorToTypesense[c] = [c];
}

// ── Interior Colors ─────────────────────────────────────────
const standardInteriorColors = ["Black", "Gray", "Brown", "Beige", "White", "Red"];
const otherInteriorColors = ["Blue", "Gold", "Orange", "Pink", "Purple", "Yellow"];

export const interiorColorToDisplay: Record<string, string> = {};
for (const c of standardInteriorColors) interiorColorToDisplay[c] = c;
for (const c of otherInteriorColors) interiorColorToDisplay[c] = "Other";

export const interiorColorToTypesense: Record<string, string[]> = {
  Other: otherInteriorColors,
};
for (const c of standardInteriorColors) {
  interiorColorToTypesense[c] = [c];
}

// ── Powertrain Types ────────────────────────────────────────
export const powertrainToDisplay: Record<string, string> = {
  BEV: "Electric",
  HEV: "Hybrid",
  PHEV: "Plug-In Hybrid",
  EREV: "EREV",
  FCEV: "FCEV",
};

export const powertrainToTypesense: Record<string, string[]> = {
  Electric: ["BEV"],
  Hybrid: ["HEV"],
  "Plug-In Hybrid": ["PHEV"],
  EREV: ["EREV"],
  FCEV: ["FCEV"],
};

// ── Generic helpers ─────────────────────────────────────────

/** Collapse raw Typesense facet values into display groups, summing counts */
export function collapseFacetValues(
  rawFacets: { value: string; count: number }[],
  toDisplayMap: Record<string, string>
): { value: string; count: number }[] {
  const grouped = new Map<string, number>();
  for (const { value, count } of rawFacets) {
    const display = toDisplayMap[value] ?? value;
    grouped.set(display, (grouped.get(display) ?? 0) + count);
  }
  return Array.from(grouped.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
}

/** Expand display-level filter values into raw Typesense values */
export function expandFilterValues(
  displayValues: string[],
  toTypesenseMap: Record<string, string[]>
): string[] {
  const expanded: string[] = [];
  for (const v of displayValues) {
    const mapped = toTypesenseMap[v];
    if (mapped) {
      expanded.push(...mapped);
    } else {
      expanded.push(v); // pass through unmapped values
    }
  }
  return expanded;
}
