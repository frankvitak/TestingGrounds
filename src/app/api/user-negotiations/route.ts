import { NextRequest, NextResponse } from "next/server";
import { kv } from "@vercel/kv";
import { auth } from "@clerk/nextjs/server";

interface Negotiation {
  negotiationId: string;
  vin: string;
  status: "pending" | "has_otd";
  lowestOtdPrice?: number;
}

const DEMO_NEGOTIATIONS: Record<string, Negotiation> = {
  "4T1BF1FK5FU123456": { negotiationId: "neg-001", vin: "4T1BF1FK5FU123456", status: "has_otd", lowestOtdPrice: 29875 },
  "1HGCV1F34PA012345": { negotiationId: "neg-002", vin: "1HGCV1F34PA012345", status: "has_otd", lowestOtdPrice: 31500 },
  "JM3KFBCM5R0234567": { negotiationId: "neg-003", vin: "JM3KFBCM5R0234567", status: "pending" },
  "4S4BTANC4R3345678": { negotiationId: "neg-004", vin: "4S4BTANC4R3345678", status: "has_otd", lowestOtdPrice: 38200 },
  "KM8J3CA46RU456789": { negotiationId: "neg-005", vin: "KM8J3CA46RU456789", status: "pending" },
  "1FA6P8TH5R5567890": { negotiationId: "neg-006", vin: "1FA6P8TH5R5567890", status: "has_otd", lowestOtdPrice: 33100 },
  "1G1YB2D48R5678901": { negotiationId: "neg-007", vin: "1G1YB2D48R5678901", status: "has_otd", lowestOtdPrice: 65200 },
};

function kvKey(userId: string) {
  return `user-negotiations:${userId}`;
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.userId) {
      return NextResponse.json({ negotiations: {} });
    }
    const negotiations = await kv.get<Record<string, Negotiation>>(kvKey(session.userId));
    return NextResponse.json({ negotiations: negotiations ?? {} });
  } catch (e) {
    console.error("Failed to fetch negotiations from KV:", e);
    return NextResponse.json({ negotiations: {} });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const key = kvKey(session.userId);
    let negotiations = (await kv.get<Record<string, Negotiation>>(key)) ?? {};

    switch (body.action) {
      case "create": {
        if (!body.vin) return NextResponse.json({ error: "vin required" }, { status: 400 });
        const negId = `neg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        negotiations[body.vin] = { negotiationId: negId, vin: body.vin, status: "pending" };
        await kv.set(key, negotiations);
        return NextResponse.json({ negotiations, negotiationId: negId });
      }
      case "setPrice": {
        if (!body.vin || typeof body.price !== "number") {
          return NextResponse.json({ error: "vin and price required" }, { status: 400 });
        }
        const neg = negotiations[body.vin];
        if (!neg) return NextResponse.json({ error: "Negotiation not found" }, { status: 404 });
        negotiations[body.vin] = { ...neg, status: "has_otd", lowestOtdPrice: body.price };
        await kv.set(key, negotiations);
        return NextResponse.json({ negotiations });
      }
      case "reset": {
        negotiations = {};
        await kv.set(key, negotiations);
        return NextResponse.json({ negotiations });
      }
      case "seed": {
        negotiations = { ...DEMO_NEGOTIATIONS };
        await kv.set(key, negotiations);
        return NextResponse.json({ negotiations });
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (e) {
    console.error("Failed to update negotiations:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
