import type { InventoryType } from "@/types/listing";
import type { SortOption } from "@/types/search";

/**
 * Convert a SortOption + condition into a Typesense sort_by string.
 *
 * Typesense field mapping:
 *   year → neo_year, mileage → miles
 *
 * BUSINESS RULE: `bounty:desc` MUST always be the secondary sort (tiebreaker)
 * Price field: `msrp` for new, `price` for used/certified
 * Default: new = price_asc, used/certified = price_desc
 * distance_asc is a placeholder — falls back to bounty:desc for now
 */
export function buildSortString(
  sort: SortOption,
  condition: InventoryType,
): string {
  const priceField = condition === "new" ? "msrp" : "price";

  // BUSINESS RULE: bounty:desc is always the tiebreaker sort
  switch (sort) {
    case "price_asc":
      return `${priceField}:asc,bounty:desc`;
    case "price_desc":
      return `${priceField}:desc,bounty:desc`;
    case "msrp_asc":
      return `msrp:asc,bounty:desc`;
    case "msrp_desc":
      return `msrp:desc,bounty:desc`;
    case "year_desc":
      return `neo_year:desc,bounty:desc`;
    case "year_asc":
      return `neo_year:asc,bounty:desc`;
    case "mileage_asc":
      return `miles:asc,bounty:desc`;
    case "dos_active_desc":
      return `dos_active:desc,bounty:desc`;
    case "dos_active_asc":
      return `dos_active:asc,bounty:desc`;
    case "distance_asc":
      // Placeholder: location-based sort needs lat/lng from user
      // Future: `location(lat, lng):asc,bounty:desc`
      return `bounty:desc`;
    default: {
      // Exhaustiveness check
      const _exhaustive: never = sort;
      return _exhaustive;
    }
  }
}

/** Return the default sort for a given condition */
export function getDefaultSort(condition: InventoryType): SortOption {
  // New vehicles default to price (distance_asc placeholder not ready yet)
  // Used/certified default to bounty (best deals first)
  return condition === "new" ? "price_asc" : "price_desc";
}
