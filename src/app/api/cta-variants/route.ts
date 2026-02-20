import { NextRequest, NextResponse } from "next/server";
import { kv } from "@vercel/kv";
import { auth } from "@clerk/nextjs/server";
import { isAdminEmail } from "@/lib/auth";

const KV_KEY = "cta-variants";

export interface CTAVariantData {
  listingVariants: { id: string; label: string; createdAt: string }[];
  activeListingId: string;
  vdpVariants: { id: string; label: string; createdAt: string }[];
  activeVdpId: string;
  vdpOtdCellVariants: { id: string; label: string; createdAt: string }[];
  activeVdpOtdCellId: string;
}

const DEFAULTS: CTAVariantData = {
  listingVariants: [
    { id: "listing-default", label: "Get Your Verified OTD", createdAt: "2026-01-01" },
  ],
  activeListingId: "listing-default",
  vdpVariants: [
    { id: "vdp-default", label: "Get Your Verified OTD", createdAt: "2026-01-01" },
  ],
  activeVdpId: "vdp-default",
  vdpOtdCellVariants: [
    { id: "vdp-otd-cell-default", label: "GET OTD", createdAt: "2026-01-01" },
  ],
  activeVdpOtdCellId: "vdp-otd-cell-default",
};

async function getData(): Promise<CTAVariantData> {
  const data = await kv.get<CTAVariantData>(KV_KEY);
  if (data) return data;
  // Seed defaults on first access
  await kv.set(KV_KEY, DEFAULTS);
  return DEFAULTS;
}

export async function GET() {
  try {
    const data = await getData();
    return NextResponse.json(data);
  } catch (e) {
    console.error("Failed to fetch CTA variants from KV:", e);
    return NextResponse.json(DEFAULTS);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check admin by fetching user email from Clerk
    const { clerkClient } = await import("@clerk/nextjs/server");
    const client = await clerkClient();
    const user = await client.users.getUser(session.userId);
    const email = user.emailAddresses[0]?.emailAddress;
    if (!isAdminEmail(email)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json() as CTAVariantData;

    // Basic validation: ensure all fields exist
    if (
      !Array.isArray(body.listingVariants) ||
      !Array.isArray(body.vdpVariants) ||
      !Array.isArray(body.vdpOtdCellVariants) ||
      !body.activeListingId ||
      !body.activeVdpId ||
      !body.activeVdpOtdCellId
    ) {
      return NextResponse.json({ error: "Invalid data shape" }, { status: 400 });
    }

    await kv.set(KV_KEY, body);
    return NextResponse.json(body);
  } catch (e) {
    console.error("Failed to update CTA variants:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
