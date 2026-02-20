import { NextRequest, NextResponse } from "next/server";
import { kv } from "@vercel/kv";
import { auth } from "@clerk/nextjs/server";

type Reaction = "liked" | "disliked";

function kvKey(userId: string) {
  return `user-reactions:${userId}`;
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.userId) {
      return NextResponse.json({ reactions: {} });
    }
    const reactions = await kv.get<Record<string, Reaction>>(kvKey(session.userId));
    return NextResponse.json({ reactions: reactions ?? {} });
  } catch (e) {
    console.error("Failed to fetch user reactions from KV:", e);
    return NextResponse.json({ reactions: {} });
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
    const reactions = (await kv.get<Record<string, Reaction>>(key)) ?? {};

    if (body.remove && body.vehicleId) {
      delete reactions[body.vehicleId];
    } else if (body.vehicleId && (body.reaction === "liked" || body.reaction === "disliked")) {
      reactions[body.vehicleId] = body.reaction;
    } else {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    await kv.set(key, reactions);
    return NextResponse.json({ reactions });
  } catch (e) {
    console.error("Failed to update user reactions:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
