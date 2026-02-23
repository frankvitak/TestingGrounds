import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { searchVehicles } from "@/lib/search/search-vehicles";
import { getDefaultSort } from "@/lib/search/build-sort";
import { generateMockSearchResults } from "@/lib/search/mock-listings";
import type { SearchFilters } from "@/types/search";

/**
 * Parse a comma-separated query param into a string array.
 * Returns undefined if the param is missing or empty.
 */
function parseCommaSeparated(value: string | null): string[] | undefined {
  if (!value) return undefined;
  const items = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

/** Zod schema for search query parameters (Zod v4 — API is same as v3 here) */
const searchParamsSchema = z.object({
  condition: z.enum(["new", "used", "certified"]).default("used"),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(24),
  sort: z
    .enum([
      "price_asc",
      "price_desc",
      "year_desc",
      "year_asc",
      "mileage_asc",
      "distance_asc",
      "dos_active_desc",
      "dos_active_asc",
      "msrp_asc",
      "msrp_desc",
    ])
    .optional(),
  year_min: z.coerce.number().int().min(1900).optional(),
  year_max: z.coerce.number().int().max(2030).optional(),
  price_min: z.coerce.number().min(0).optional(),
  price_max: z.coerce.number().min(0).optional(),
  mileage_min: z.coerce.number().min(0).optional(),
  mileage_max: z.coerce.number().min(0).optional(),
  q: z.string().optional(),
  zip: z.string().regex(/^\d{5}$/).optional(),
  radius: z.coerce.number().min(1).max(500).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;

    // Build a plain object from query params for Zod parsing
    const rawParams: Record<string, string> = {};
    for (const key of [
      "condition",
      "page",
      "per_page",
      "sort",
      "q",
      "year_min",
      "year_max",
      "price_min",
      "price_max",
      "mileage_min",
      "mileage_max",
      "zip",
      "radius",
      "lat",
      "lng",
    ]) {
      const val = searchParams.get(key);
      if (val !== null) {
        rawParams[key] = val;
      }
    }

    // Parse and validate scalar params
    const parsed = searchParamsSchema.safeParse(rawParams);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid parameters", details: parsed.error.issues },
        { status: 400 },
      );
    }

    const { condition, page, per_page, sort, q, ...ranges } = parsed.data;

    // Parse comma-separated array params (not in Zod schema to keep it simple)
    const make = parseCommaSeparated(searchParams.get("make"));
    const model = parseCommaSeparated(searchParams.get("model"));
    const trim = parseCommaSeparated(searchParams.get("trim"));
    const body_type = parseCommaSeparated(searchParams.get("body_type"));
    const fuel_type = parseCommaSeparated(searchParams.get("fuel_type"));
    const exterior_color = parseCommaSeparated(
      searchParams.get("exterior_color"),
    );
    const interior_color = parseCommaSeparated(
      searchParams.get("interior_color"),
    );
    const drivetrain = parseCommaSeparated(searchParams.get("drivetrain"));
    const transmission = parseCommaSeparated(searchParams.get("transmission"));
    const engine = parseCommaSeparated(searchParams.get("engine"));
    const powertrain_type = parseCommaSeparated(
      searchParams.get("powertrain_type"),
    );

    // Check if using mock listings (toggled via /admin panel)
    const shouldUseMockData = searchParams.get("useMockData") === "true";

    if (shouldUseMockData) {
      const result = generateMockSearchResults({
        page,
        per_page,
        sort,
        condition,
        make,
        model,
        trim,
        body_type,
        fuel_type,
        exterior_color,
        interior_color,
        drivetrain,
        transmission,
        engine,
        powertrain_type,
        year_min: ranges.year_min,
        year_max: ranges.year_max,
        price_min: ranges.price_min,
        price_max: ranges.price_max,
        mileage_min: ranges.mileage_min,
        mileage_max: ranges.mileage_max,
      });
      return NextResponse.json(result);
    }

    // Build the full SearchFilters object
    const filters: SearchFilters = {
      condition,
      page,
      per_page,
      sort: sort ?? getDefaultSort(condition),
      make,
      model,
      trim,
      body_type,
      fuel_type,
      exterior_color,
      interior_color,
      drivetrain,
      transmission,
      engine,
      powertrain_type,
      q,
      ...ranges,
    };

    const result = await searchVehicles(filters);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Search API error:", error);

    // Return a useful error in development, generic in production
    const message =
      process.env.NODE_ENV === "development" && error instanceof Error
        ? error.message
        : "Internal server error";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
