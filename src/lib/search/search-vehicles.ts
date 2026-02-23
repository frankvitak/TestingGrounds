import type { VehicleListing } from "@/types/listing";
import type { SearchFilters, SearchResponse, FacetValue } from "@/types/search";
import { getTypesenseClient } from "@/lib/typesense";
import { buildFilterString } from "./build-filters";
import { buildSortString } from "./build-sort";
import {
  collapseFacetValues,
  bodyTypeToDisplay,
  fuelTypeToDisplay,
  exteriorColorToDisplay,
  interiorColorToDisplay,
  powertrainToDisplay,
} from "./mappings";

/**
 * Typesense field name mapping (schema uses neo_ prefix for normalized fields):
 *   make → neo_make, model → neo_model, trim → neo_trim,
 *   year → neo_year, body_type → neo_body_type, fuel_type → neo_fuel_type,
 *   exterior_color → base_exterior_color, interior_color → base_interior_color,
 *   powertrain_type → neo_powertrain_type, drivetrain → neo_drivetrain,
 *   transmission → neo_transmission, engine → neo_engine,
 *   mileage → miles, dealer_name → seller_name,
 *   photo_url → photo_url (pipe-delimited)
 */

/** Fields to request from Typesense (excludes internal/sensitive fields) */
const INCLUDE_FIELDS =
  "id,vin,neo_year,neo_make,neo_model,neo_trim,neo_body_type,neo_fuel_type,base_exterior_color,base_interior_color,neo_powertrain_type,neo_drivetrain,neo_transmission,neo_engine,msrp,price,miles,photo_url,seller_name,city,state,is_certified,dos_active,dom_active,in_transit,carfax_1_owner,carfax_clean_title";

/** Facet fields to request */
const FACET_FIELDS =
  "neo_make,neo_model,neo_trim,neo_body_type,neo_fuel_type,base_exterior_color,base_interior_color,neo_year,neo_powertrain_type,neo_drivetrain,neo_transmission,neo_engine";

/** Map of Typesense facet field name → toDisplay mapping for normalization */
const FACET_DISPLAY_MAPS: Record<string, Record<string, string>> = {
  neo_body_type: bodyTypeToDisplay,
  neo_fuel_type: fuelTypeToDisplay,
  base_exterior_color: exteriorColorToDisplay,
  base_interior_color: interiorColorToDisplay,
  neo_powertrain_type: powertrainToDisplay,
};

/**
 * Map from Typesense facet field names to our API-facing field names.
 * The API consumer sees "make", not "neo_make".
 */
const FACET_FIELD_RENAME: Record<string, string> = {
  neo_make: "make",
  neo_model: "model",
  neo_trim: "trim",
  neo_body_type: "body_type",
  neo_fuel_type: "fuel_type",
  base_exterior_color: "exterior_color",
  base_interior_color: "interior_color",
  neo_year: "year",
  neo_powertrain_type: "powertrain_type",
  neo_drivetrain: "drivetrain",
  neo_transmission: "transmission",
  neo_engine: "engine",
};

/**
 * Main search orchestrator.
 *
 * 1. Determines collection from condition
 * 2. Builds filter_by and sort_by strings
 * 3. Executes Typesense search
 * 4. Transforms hits + normalizes facets
 * 5. Returns a typed SearchResponse
 */
export async function searchVehicles(
  filters: SearchFilters,
): Promise<SearchResponse> {
  const client = getTypesenseClient();

  // Determine collection: "new" → listings_new, "used"/"certified" → listings_used
  const collection =
    filters.condition === "new" ? "listings_new" : "listings_used";

  const filterBy = buildFilterString(filters);
  const sortBy = buildSortString(filters.sort, filters.condition);

  // Execute the search
  const queryText = filters.q || "*";
  const searchParams: Record<string, unknown> = {
    q: queryText,
    filter_by: filterBy,
    sort_by: sortBy,
    page: filters.page,
    per_page: filters.per_page,
    include_fields: INCLUDE_FIELDS,
    facet_by: FACET_FIELDS,
    max_facet_values: 100,
  };
  if (queryText !== "*") {
    searchParams.query_by = "neo_make,neo_model,neo_trim,neo_body_type,seller_name";
  }

  const result = await client
    .collections(collection)
    .documents()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .search(searchParams as any);

  // Transform hits into VehicleListing[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hits: VehicleListing[] = (result.hits ?? []).map((hit: any) => {
    const doc = hit.document as Record<string, unknown>;
    return transformDocument(doc, filters.condition);
  });

  // Transform facets
  const facets = transformFacets(result.facet_counts);

  // Calculate total pages
  const found = result.found;
  const totalPages = Math.ceil(found / filters.per_page);

  return {
    hits,
    found,
    page: filters.page,
    total_pages: totalPages,
    facets,
  };
}

/**
 * Facets-only query — lightweight (per_page: 0, no documents returned).
 * Used by the /api/facets endpoint so filter dropdowns can populate
 * independently of the main search results.
 */
export async function searchFacetsOnly(
  condition: string,
  make?: string[],
): Promise<Record<string, FacetValue[]>> {
  const client = getTypesenseClient();

  const collection =
    condition === "new" ? "listings_new" : "listings_used";

  const filterParts: string[] = ["excluded:=false"];
  if (condition === "certified") {
    filterParts.push("is_certified:=true");
  }
  if (make && make.length > 0) {
    if (make.length === 1) {
      filterParts.push(`neo_make:=${make[0]}`);
    } else {
      filterParts.push(`neo_make:[${make.join(", ")}]`);
    }
  }

  const result = await client
    .collections(collection)
    .documents()
    .search({
      q: "*",
      filter_by: filterParts.join(" && "),
      per_page: 0,
      facet_by: FACET_FIELDS,
      max_facet_values: 100,
    });

  return transformFacets(result.facet_counts);
}

/**
 * Transform a raw Typesense document into a VehicleListing.
 *
 * - Maps neo_* / base_* field names to our normalized VehicleListing shape
 * - Splits pipe-delimited photo_url into photos array
 * - Normalizes price (msrp for new → price field)
 */
export function transformDocument(
  doc: Record<string, unknown>,
  condition: string,
): VehicleListing {
  // Split photo_url on "|" to get all photos
  const rawPhotoUrl = (doc.photo_url as string) ?? "";
  const photos = rawPhotoUrl ? rawPhotoUrl.split("|") : [];
  const firstPhoto = photos[0] ?? "";

  // Normalize price: for new vehicles, use msrp; for used, use price
  const price =
    condition === "new"
      ? ((doc.msrp as number) ?? 0)
      : ((doc.price as number) ?? 0);

  return {
    id: (doc.id as string) ?? "",
    vin: (doc.vin as string) ?? "",
    year: (doc.neo_year as number) ?? 0,
    make: (doc.neo_make as string) ?? "",
    model: (doc.neo_model as string) ?? "",
    trim: (doc.neo_trim as string) ?? "",
    body_type: (doc.neo_body_type as string) ?? "",
    fuel_type: (doc.neo_fuel_type as string) ?? "",
    exterior_color: (doc.base_exterior_color as string) ?? "",
    interior_color: (doc.base_interior_color as string) ?? "",
    powertrain_type: (doc.neo_powertrain_type as string) ?? "",
    drivetrain: (doc.neo_drivetrain as string) ?? "",
    transmission: (doc.neo_transmission as string) ?? "",
    engine: (doc.neo_engine as string) ?? "",
    price,
    mileage: (doc.miles as number) ?? 0,
    photo_url: firstPhoto,
    photos,
    dealer_name: (doc.seller_name as string) ?? "",
    city: (doc.city as string) ?? "",
    state: (doc.state as string) ?? "",
    is_certified: (doc.is_certified as boolean) ?? false,
    dos_active: (doc.dos_active as number) ?? undefined,
    dom_active: (doc.dom_active as number) ?? undefined,
    in_transit: (doc.in_transit as boolean) ?? false,
    carfax_1_owner: (doc.carfax_1_owner as boolean) ?? false,
    carfax_clean_title: (doc.carfax_clean_title as boolean) ?? false,
  };
}

/**
 * Transform Typesense facet_counts into our Record<string, FacetValue[]> format.
 *
 * - Renames Typesense field names (neo_make → make, etc.)
 * - Applies display normalization (collapsing) for known fields
 */
function transformFacets(
  facetCounts?: {
    counts: { count: number; highlighted: string; value: string }[];
    field_name: string;
    sampled: boolean;
    stats: Record<string, unknown>;
  }[],
): Record<string, FacetValue[]> {
  const facets: Record<string, FacetValue[]> = {};

  if (!facetCounts) return facets;

  for (const facet of facetCounts) {
    const tsFieldName = facet.field_name as string;
    // Use our clean API field name, falling back to the Typesense name
    const apiFieldName = FACET_FIELD_RENAME[tsFieldName] ?? tsFieldName;

    const rawValues = facet.counts.map((c) => ({
      value: c.value,
      count: c.count,
    }));

    // Apply display normalization if we have a mapping for this field
    const displayMap = FACET_DISPLAY_MAPS[tsFieldName];
    if (displayMap) {
      facets[apiFieldName] = collapseFacetValues(rawValues, displayMap);
    } else {
      // No normalization needed — sort by count descending
      facets[apiFieldName] = rawValues.sort((a, b) => b.count - a.count);
    }
  }

  return facets;
}
