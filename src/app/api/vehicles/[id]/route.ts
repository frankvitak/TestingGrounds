import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVehicleById } from "@/lib/search/get-vehicle";

const paramsSchema = z.object({
  condition: z.enum(["new", "used", "certified"]).default("used"),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const rawCondition = request.nextUrl.searchParams.get("condition");
    const parsed = paramsSchema.safeParse({
      condition: rawCondition ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid parameters", details: parsed.error.issues },
        { status: 400 },
      );
    }

    const vehicle = await getVehicleById(id, parsed.data.condition);

    if (!vehicle) {
      return NextResponse.json(
        { error: "Vehicle not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(vehicle);
  } catch (error) {
    console.error("Vehicle API error:", error);

    const message =
      process.env.NODE_ENV === "development" && error instanceof Error
        ? error.message
        : "Internal server error";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
