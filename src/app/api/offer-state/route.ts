import { NextRequest, NextResponse } from "next/server";
import { kv } from "@vercel/kv";
import { auth } from "@clerk/nextjs/server";

function kvKey(userId: string, negotiationId: string) {
  return `offer-state:${userId}:${negotiationId}`;
}

/** Prefix scan key for all offer states belonging to a user */
function kvPrefix(userId: string) {
  return `offer-state:${userId}:`;
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const negotiationId = req.nextUrl.searchParams.get("negotiationId");
    if (!negotiationId) {
      return NextResponse.json({ error: "negotiationId required" }, { status: 400 });
    }

    const state = await kv.get(kvKey(session.userId, negotiationId));
    if (!state) {
      return NextResponse.json({
        negotiationId,
        state: "not_reviewed",
        contactInfoSubmitted: false,
      });
    }
    return NextResponse.json(state);
  } catch (e) {
    console.error("Failed to fetch offer state from KV:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (!body.negotiationId) {
      return NextResponse.json({ error: "negotiationId required" }, { status: 400 });
    }

    await kv.set(kvKey(session.userId, body.negotiationId), body);
    return NextResponse.json(body);
  } catch (e) {
    console.error("Failed to update offer state:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Scan for all offer-state keys for this user and delete them
    const prefix = kvPrefix(session.userId);
    let cursor: number = 0;
    do {
      const result = await kv.scan(cursor, { match: `${prefix}*`, count: 100 });
      const nextCursor = Number(result[0]);
      const keys = result[1] as string[];
      if (keys.length > 0) {
        await Promise.all(keys.map((k) => kv.del(k)));
      }
      cursor = nextCursor;
    } while (cursor !== 0);

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Failed to delete offer states:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
