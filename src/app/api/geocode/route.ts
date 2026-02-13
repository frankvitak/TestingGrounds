import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/geocode?zip=12345
 *
 * Converts a US zip code to lat/lng coordinates using the US Census Bureau geocoder.
 * Results are cached in-memory so repeated lookups for the same zip are instant.
 *
 * Returns: { lat: number, lng: number } on success
 *          { error: string } on failure
 */

// Simple in-memory cache — survives across requests in the same server process
const geocodeCache = new Map<string, { lat: number; lng: number }>();

const ZIP_REGEX = /^\d{5}$/;

export async function GET(request: NextRequest) {
  const zip = request.nextUrl.searchParams.get("zip");

  if (!zip || !ZIP_REGEX.test(zip)) {
    return NextResponse.json(
      { error: "Invalid zip code. Must be a 5-digit US zip code." },
      { status: 400 },
    );
  }

  // Check cache first
  const cached = geocodeCache.get(zip);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const censusUrl = new URL(
      "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress",
    );
    censusUrl.searchParams.set("address", zip);
    censusUrl.searchParams.set("benchmark", "Public_AR_Current");
    censusUrl.searchParams.set("format", "json");

    const response = await fetch(censusUrl.toString(), {
      signal: AbortSignal.timeout(5000), // 5s timeout
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Geocoding service returned an error." },
        { status: 502 },
      );
    }

    const data = await response.json();

    const matches = data?.result?.addressMatches;
    if (!matches || matches.length === 0) {
      return NextResponse.json(
        { error: "Zip code not found." },
        { status: 404 },
      );
    }

    const coords = matches[0].coordinates;
    const result = {
      lat: coords.y as number,
      lng: coords.x as number,
    };

    // Cache the result
    geocodeCache.set(zip, result);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Geocode error:", error);
    return NextResponse.json(
      { error: "Failed to geocode zip code." },
      { status: 500 },
    );
  }
}
