import type { VehicleListing } from "@/types/listing";
import { getTypesenseClient } from "@/lib/typesense";
import { transformDocument } from "./search-vehicles";

/**
 * Fetch a single vehicle by ID from Typesense.
 *
 * - Maps condition to the correct collection
 * - Checks `excluded !== true` (business rule — .retrieve() bypasses filter_by)
 * - For "certified", verifies `is_certified === true`
 * - Returns null if not found or excluded
 */
export async function getVehicleById(
  id: string,
  condition: "new" | "used" | "certified",
): Promise<VehicleListing | null> {
  const client = getTypesenseClient();

  const collection =
    condition === "new"
      ? (process.env.TYPESENSE_NEW_COLLECTION ?? "listings_new")
      : (process.env.TYPESENSE_USED_COLLECTION ?? "listings_used");

  try {
    const doc = (await client
      .collections(collection)
      .documents(id)
      .retrieve()) as Record<string, unknown>;

    // Business rule: excluded vehicles must never be shown
    if (doc.excluded === true) {
      return null;
    }

    // For certified condition, verify the vehicle is actually certified
    if (condition === "certified" && doc.is_certified !== true) {
      return null;
    }

    return transformDocument(doc, condition);
  } catch (error: unknown) {
    // Typesense returns 404 for missing documents
    if (
      error instanceof Error &&
      "httpStatus" in error &&
      (error as { httpStatus: number }).httpStatus === 404
    ) {
      return null;
    }
    throw error;
  }
}
