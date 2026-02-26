import { NextRequest, NextResponse } from "next/server";

/**
 * Single Segmentation API query, segmented by a boolean expression
 * (whether $current_url contains "all_state=true").
 * Returns two buckets: widget (true) and noWidget (false).
 * Cached 10 min — 1 call per load, max 6/hr.
 */

const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 10 * 60 * 1000;

export async function GET(req: NextRequest) {
  const secret = process.env.MIXPANEL_API_SECRET;
  const username = process.env.MIXPANEL_SERVICE_ACCOUNT;
  if (!secret || !username) {
    return NextResponse.json(
      { error: "MIXPANEL_SERVICE_ACCOUNT or MIXPANEL_API_SECRET not configured" },
      { status: 500 },
    );
  }

  const params = req.nextUrl.searchParams;
  const from = params.get("from");
  const to = params.get("to");
  const unit = params.get("unit") || "day";
  const type = params.get("type") || "general";

  if (!from || !to) {
    return NextResponse.json({ error: "from and to are required" }, { status: 400 });
  }

  const cacheKey = `allstate|${from}|${to}|${unit}|${type}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return NextResponse.json(cached.data);
  }

  // Single query: filter to success page, segment by boolean (has all_state=true)
  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("project_id", process.env.MIXPANEL_PROJECT_ID || "");
  url.searchParams.set("event", "Page View");
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("unit", unit);
  url.searchParams.set("type", type);
  url.searchParams.set("where", 'properties["Category"] == "Lead Sales Flow" and properties["Version"] == "Success Page"');
  // Segment on boolean: does the URL contain all_state=true?
  url.searchParams.set("on", '"all_state=true" in properties["$current_url"]');

  const auth = Buffer.from(`${username}:${secret}`).toString("base64");

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json(
      { error: "Mixpanel API error", detail: text.slice(0, 500) },
      { status: res.status },
    );
  }

  const json = await res.json();

  // Debug: return raw response shape so we can verify the query is filtering correctly
  const debugKeys = Object.keys(json?.data?.values || {});
  const debugTotals: Record<string, number> = {};
  for (const [k, v] of Object.entries(json?.data?.values || {})) {
    debugTotals[k] = Object.values(v as Record<string, number>).reduce((a, b) => a + b, 0);
  }

  const series: string[] = json?.data?.series ? [...json.data.series].sort() : [];
  const values: Record<string, Record<string, number>> = json?.data?.values || {};

  // Mixpanel returns keys "true" and "false" (or "1" and "0") for boolean segmentation
  const widget: Record<string, number> = {};
  const noWidget: Record<string, number> = {};

  for (const d of series) {
    widget[d] = 0;
    noWidget[d] = 0;
  }

  for (const [key, dateValues] of Object.entries(values)) {
    const isWidget = key === "true" || key === "1" || key === "True";
    const target = isWidget ? widget : noWidget;
    for (const d of series) {
      target[d] += dateValues[d] ?? 0;
    }
  }

  const data = { series, widget, noWidget, _debug: { keys: debugKeys, totals: debugTotals, queryUrl: url.toString().replace(/Basic [^&]+/, "Basic ***") } };
  cache.set(cacheKey, { data, expires: Date.now() + CACHE_TTL });

  return NextResponse.json(data);
}
