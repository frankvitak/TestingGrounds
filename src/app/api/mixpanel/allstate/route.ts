import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30; // seconds — Export API can be slow for large date ranges

/**
 * Uses Mixpanel's Export API (data.mixpanel.com) which streams raw events as JSONL.
 * It has concurrent-request limits (5 at a time) but no hourly query cap,
 * so it won't 429 from normal dashboard usage.
 *
 * We aggregate raw events server-side into the series/values shape the frontend expects.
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
  const event = params.get("event");
  const unit = params.get("unit") || "day";
  const type = params.get("type") || "general"; // "unique" or "general"

  if (!from || !to || !event) {
    return NextResponse.json(
      { error: "from, to, and event query params are required" },
      { status: 400 }
    );
  }

  const cacheKey = `allstate-export|${from}|${to}|${event}|${unit}|${type}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return NextResponse.json(cached.data);
  }

  // Build Export API URL
  const url = new URL("https://data.mixpanel.com/api/2.0/export");
  url.searchParams.set("project_id", process.env.MIXPANEL_PROJECT_ID || "");
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("event", JSON.stringify([event]));
  // Critical: filter server-side so we only stream success page events, not ALL page views
  url.searchParams.set("where", 'properties["Name"] == "Lead Sales Success Page"');

  const auth = Buffer.from(`${username}:${secret}`).toString("base64");

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json(
      { error: "Mixpanel Export API error", detail: text },
      { status: res.status }
    );
  }

  const text = await res.text();
  const lines = text.trim().split("\n").filter(Boolean);

  // Parse raw JSONL events and aggregate
  // Each line: { "event": "...", "properties": { "$current_url": "...", "time": ..., "distinct_id": "...", ... } }
  // We bucket by whether $current_url contains "all_state=true"
  // Key by time bucket (hour or day)

  const widgetBuckets = new Map<string, Set<string> | number>();
  const noWidgetBuckets = new Map<string, Set<string> | number>();
  const isUnique = type === "unique";

  for (const line of lines) {
    let parsed: { properties?: Record<string, unknown> };
    try {
      parsed = JSON.parse(line);
    } catch {
      continue;
    }
    const props = parsed.properties;
    if (!props) continue;

    const currentUrl = String(props["Current URL"] || props["$current_url"] || "");
    const isWidget = currentUrl.includes("all_state=true");
    const target = isWidget ? widgetBuckets : noWidgetBuckets;

    const timestamp = Number(props["time"]) * 1000;
    const d = new Date(timestamp);
    let bucket: string;
    if (unit === "hour") {
      bucket = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00:00`;
    } else {
      bucket = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    }

    if (isUnique) {
      const distinctId = String(props["distinct_id"] || props["$distinct_id"] || "");
      if (!target.has(bucket)) target.set(bucket, new Set<string>());
      (target.get(bucket) as Set<string>).add(distinctId);
    } else {
      target.set(bucket, ((target.get(bucket) as number) || 0) + 1);
    }
  }

  // Build sorted series (union of all buckets)
  const allBuckets = new Set<string>();
  for (const k of widgetBuckets.keys()) allBuckets.add(k);
  for (const k of noWidgetBuckets.keys()) allBuckets.add(k);
  const series = [...allBuckets].sort();

  const getVal = (m: Map<string, Set<string> | number>, key: string): number => {
    const v = m.get(key);
    if (!v) return 0;
    if (v instanceof Set) return v.size;
    return v;
  };

  const data = {
    series,
    widget: Object.fromEntries(series.map((d) => [d, getVal(widgetBuckets, d)])),
    noWidget: Object.fromEntries(series.map((d) => [d, getVal(noWidgetBuckets, d)])),
  };

  cache.set(cacheKey, { data, expires: Date.now() + CACHE_TTL });
  return NextResponse.json(data);
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}
