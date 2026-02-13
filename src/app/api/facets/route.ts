import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { searchFacetsOnly } from "@/lib/search/search-vehicles";

/**
 * GET /api/facets — Lightweight facets-only endpoint.
 *
 * Returns normalized facet counts without any documents.
 * Used by filter sidebar to populate dropdown options independently
 * of the main search results (faster, cacheable).
 *
 * Query params:
 *   - condition: "new" | "used" | "certified" (default: "used")
 *   - make: comma-separated make names (optional, narrows model/trim facets)
 */

const facetsParamsSchema = z.object({
  condition: z.enum(["new", "used", "certified"]).default("used"),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;

    const rawParams: Record<string, string> = {};
    const conditionVal = searchParams.get("condition");
    if (conditionVal !== null) {
      rawParams.condition = conditionVal;
    }

    const parsed = facetsParamsSchema.safeParse(rawParams);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid parameters", details: parsed.error.issues },
        { status: 400 },
      );
    }

    const { condition } = parsed.data;

    // Parse optional make filter
    const makeParam = searchParams.get("make");
    const make = makeParam
      ? makeParam.split(",").map((s) => s.trim()).filter(Boolean)
      : undefined;

    const facets = await searchFacetsOnly(
      condition,
      make && make.length > 0 ? make : undefined,
    );

    return NextResponse.json({ facets });
  } catch (error) {
    console.error("Facets API error:", error);

    const message =
      process.env.NODE_ENV === "development" && error instanceof Error
        ? error.message
        : "Internal server error";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
