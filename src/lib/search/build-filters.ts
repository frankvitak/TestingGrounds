import type { SearchFilters } from "@/types/search";
import {
  expandFilterValues,
  bodyTypeToTypesense,
  fuelTypeToTypesense,
  exteriorColorToTypesense,
  interiorColorToTypesense,
  powertrainToTypesense,
} from "./mappings";

/**
 * Typesense field name mapping.
 *
 * The Typesense collections use `neo_` prefixed field names for normalized
 * vehicle attributes and different names for some fields:
 *   make → neo_make, model → neo_model, trim → neo_trim,
 *   body_type → neo_body_type, fuel_type → neo_fuel_type,
 *   exterior_color → base_exterior_color, interior_color → base_interior_color,
 *   powertrain_type → neo_powertrain_type, drivetrain → neo_drivetrain,
 *   transmission → neo_transmission, engine → neo_engine,
 *   year → neo_year, mileage → miles
 */

/**
 * Convert SearchFilters into a Typesense filter_by string.
 *
 * BUSINESS RULE: Always includes `excluded:=false`
 * BUSINESS RULE: "certified" condition queries the USED collection with `is_certified:=true`
 * Price field: `msrp` for new, `price` for used/certified
 * Multi-value filters use Typesense array syntax: `field:[val1, val2]`
 * Range filters: `field:>=[min] && field:<=[max]`
 */
export function buildFilterString(filters: SearchFilters): string {
  // BUSINESS RULE: excluded:=false must ALWAYS be included
  const parts: string[] = ["excluded:=false"];

  // Certified vehicles live in the used collection with a flag
  if (filters.condition === "certified") {
    parts.push("is_certified:=true");
  }

  // ── Multi-value filters ───────────────────────────────────
  if (filters.make?.length) {
    // Make values are passed through directly (no mapping needed)
    parts.push(formatMultiValue("neo_make", filters.make));
  }

  if (filters.model?.length) {
    parts.push(formatMultiValue("neo_model", filters.model));
  }

  if (filters.trim?.length) {
    parts.push(formatMultiValue("neo_trim", filters.trim));
  }

  if (filters.body_type?.length) {
    const expanded = expandFilterValues(filters.body_type, bodyTypeToTypesense);
    parts.push(formatMultiValue("neo_body_type", expanded));
  }

  if (filters.fuel_type?.length) {
    const expanded = expandFilterValues(filters.fuel_type, fuelTypeToTypesense);
    parts.push(formatMultiValue("neo_fuel_type", expanded));
  }

  if (filters.exterior_color?.length) {
    const expanded = expandFilterValues(
      filters.exterior_color,
      exteriorColorToTypesense,
    );
    parts.push(formatMultiValue("base_exterior_color", expanded));
  }

  if (filters.interior_color?.length) {
    const expanded = expandFilterValues(
      filters.interior_color,
      interiorColorToTypesense,
    );
    parts.push(formatMultiValue("base_interior_color", expanded));
  }

  if (filters.drivetrain?.length) {
    // Drivetrain passes through directly (no normalization)
    parts.push(formatMultiValue("neo_drivetrain", filters.drivetrain));
  }

  if (filters.transmission?.length) {
    // Transmission passes through directly (no normalization)
    parts.push(formatMultiValue("neo_transmission", filters.transmission));
  }

  if (filters.engine?.length) {
    // Engine passes through directly (no normalization)
    parts.push(formatMultiValue("neo_engine", filters.engine));
  }

  if (filters.powertrain_type?.length) {
    const expanded = expandFilterValues(
      filters.powertrain_type,
      powertrainToTypesense,
    );
    parts.push(formatMultiValue("neo_powertrain_type", expanded));
  }

  // ── Range filters ─────────────────────────────────────────
  const priceField = filters.condition === "new" ? "msrp" : "price";

  if (filters.price_min != null) {
    parts.push(`${priceField}:>=${filters.price_min}`);
  }
  if (filters.price_max != null) {
    parts.push(`${priceField}:<=${filters.price_max}`);
  }

  if (filters.year_min != null) {
    parts.push(`neo_year:>=${filters.year_min}`);
  }
  if (filters.year_max != null) {
    parts.push(`neo_year:<=${filters.year_max}`);
  }

  if (filters.mileage_min != null) {
    parts.push(`miles:>=${filters.mileage_min}`);
  }
  if (filters.mileage_max != null) {
    parts.push(`miles:<=${filters.mileage_max}`);
  }

  // ── Geo filter ──────────────────────────────────────────────
  if (filters.lat != null && filters.lng != null) {
    const radius = filters.radius ?? 50;
    parts.push(`location:(${filters.lat}, ${filters.lng}, ${radius} mi)`);
  }

  return parts.join(" && ");
}

/** Format a multi-value filter: `field:[val1, val2]` for multiple, `field:=val` for single */
function formatMultiValue(field: string, values: string[]): string {
  if (values.length === 1) {
    return `${field}:=${values[0]}`;
  }
  return `${field}:[${values.join(", ")}]`;
}
