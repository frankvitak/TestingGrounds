import { NextRequest, NextResponse } from "next/server";

const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

export async function GET(req: NextRequest) {
  const secret = process.env.MIXPANEL_API_SECRET;
  const username = process.env.MIXPANEL_SERVICE_ACCOUNT;
  if (!secret || !username) {
    return NextResponse.json(
      { error: "MIXPANEL_SERVICE_ACCOUNT or MIXPANEL_API_SECRET not configured" },
      { status: 500 }
    );
  }

  const params = req.nextUrl.searchParams;
  const from = params.get("from");
  const to = params.get("to");
  const event = params.get("event");
  const where = params.get("where");
  const unit = params.get("unit") || "day";
  const type = params.get("type") || "general";

  if (!from || !to || !event) {
    return NextResponse.json(
      { error: "from, to, and event query params are required" },
      { status: 400 }
    );
  }

  const cacheKey = `allstate|${from}|${to}|${event}|${where || ""}|${unit}|${type}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return NextResponse.json(cached.data);
  }

  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("project_id", process.env.MIXPANEL_PROJECT_ID || "");
  url.searchParams.set("event", event);
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("unit", unit);
  url.searchParams.set("type", type);
  if (where) {
    url.searchParams.set("where", where);
  }

  const auth = Buffer.from(`${username}:${secret}`).toString("base64");

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json(
      { error: "Mixpanel API error", detail: text },
      { status: res.status }
    );
  }

  const data = await res.json();
  cache.set(cacheKey, { data, expires: Date.now() + CACHE_TTL });

  return NextResponse.json(data);
}
