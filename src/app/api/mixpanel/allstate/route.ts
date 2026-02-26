import { NextRequest, NextResponse } from "next/server";

/**
 * Uses Mixpanel Segmentation API with 10-min cache.
 * Single query segmented by Current URL — client buckets into widget vs no-widget.
 * Only 1 API call per load, cached 10 min → well under the 60/hr limit.
 */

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
  const unit = params.get("unit") || "day";
  const type = params.get("type") || "general";

  if (!from || !to) {
    return NextResponse.json(
      { error: "from and to query params are required" },
      { status: 400 }
    );
  }

  const cacheKey = `allstate|${from}|${to}|${unit}|${type}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return NextResponse.json(cached.data);
  }

  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("project_id", process.env.MIXPANEL_PROJECT_ID || "");
  url.searchParams.set("event", "Page View");
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("unit", unit);
  url.searchParams.set("type", type);
  url.searchParams.set("on", 'properties["$current_url"]');
  url.searchParams.set("where", 'properties["Name"] == "Lead Sales Success Page"');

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

  const json = await res.json();
  const series: string[] = json?.data?.series ? [...json.data.series].sort() : [];
  const urlEntries: [string, Record<string, number>][] = Object.entries(json?.data?.values || {});

  // Bucket URLs by whether they contain all_state=true
  const widget: Record<string, number> = {};
  const noWidget: Record<string, number> = {};
  for (const d of series) {
    widget[d] = 0;
    noWidget[d] = 0;
  }

  for (const [urlKey, dateValues] of urlEntries) {
    const target = urlKey.includes("all_state=true") ? widget : noWidget;
    for (const d of series) {
      target[d] += dateValues[d] ?? 0;
    }
  }

  const data = { series, widget, noWidget };
  cache.set(cacheKey, { data, expires: Date.now() + CACHE_TTL });

  return NextResponse.json(data);
}
