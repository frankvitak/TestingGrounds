import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

/**
 * Two Segmentation API queries (no `on` — it drops events with undefined $current_url):
 * 1. All success page views (where Name == "Lead Sales Success Page")
 * 2. Widget-only (where Name == ... AND $current_url contains all_state=true)
 * No-widget = total - widget (derived).
 * File-based cache survives deploys. 30-min TTL.
 */

const CACHE_TTL_DAY = 30 * 60 * 1000;   // 30 min for daily
const CACHE_TTL_HOUR = 5 * 60 * 1000;   // 5 min for hourly (data changes each hour)
const CACHE_DIR = "/tmp/mixpanel-cache";

const memCache = new Map<string, { data: unknown; expires: number }>();

async function getCache(key: string): Promise<unknown | null> {
  const mem = memCache.get(key);
  if (mem && mem.expires > Date.now()) return mem.data;
  try {
    const filePath = path.join(CACHE_DIR, encodeURIComponent(key) + ".json");
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    if (parsed.expires > Date.now()) {
      memCache.set(key, parsed);
      return parsed.data;
    }
  } catch { /* no cache */ }
  return null;
}

async function setCache(key: string, data: unknown, ttl: number = CACHE_TTL_DAY): Promise<void> {
  const entry = { data, expires: Date.now() + ttl };
  memCache.set(key, entry);
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(
      path.join(CACHE_DIR, encodeURIComponent(key) + ".json"),
      JSON.stringify(entry),
    );
  } catch { /* ok */ }
}

async function segmentationQuery(
  auth: string,
  projectId: string,
  from: string,
  to: string,
  unit: string,
  type: string,
  where: string,
): Promise<{ series: string[]; values: Record<string, number> }> {
  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("project_id", projectId);
  url.searchParams.set("event", "Page View");
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("unit", unit);
  url.searchParams.set("type", type);
  url.searchParams.set("where", where);

  let res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${auth}` },
  });

  // Retry once after 10s on rate limit
  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 10000));
    res = await fetch(url.toString(), {
      headers: { Authorization: `Basic ${auth}` },
    });
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mixpanel ${res.status}: ${text.slice(0, 300)}`);
  }

  const json = await res.json();
  const series: string[] = json?.data?.series ? [...json.data.series].sort() : [];
  const allValues = json?.data?.values || {};

  // Without `on`, values has a single key (the event name) — flatten to date→count
  const flat: Record<string, number> = {};
  for (const d of series) {
    flat[d] = Object.values(allValues).reduce(
      (sum: number, seg: unknown) => sum + ((seg as Record<string, number>)[d] ?? 0),
      0,
    );
  }

  return { series, values: flat };
}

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

  const forceRefresh = params.get("refresh") === "1";
  const cacheTTL = unit === "hour" ? CACHE_TTL_HOUR : CACHE_TTL_DAY;
  const resultCacheKey = `allstate-v3|${from}|${to}|${unit}|${type}`;
  if (!forceRefresh) {
    const cached = await getCache(resultCacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }
  }

  const projectId = process.env.MIXPANEL_PROJECT_ID || "";
  const auth = Buffer.from(`${username}:${secret}`).toString("base64");

  const allWhere = 'properties["Name"] == "Lead Sales Success Page"';
  const widgetWhere = 'properties["Name"] == "Lead Sales Success Page" and "all_state=true" in properties["$current_url"]';

  try {
    // Cache each sub-query independently so we don't re-fetch on partial failure
    const allCacheKey = `allstate-sub|all|${from}|${to}|${unit}|${type}`;
    const widgetCacheKey = `allstate-sub|widget|${from}|${to}|${unit}|${type}`;

    let allRes = !forceRefresh ? await getCache(allCacheKey) as { series: string[]; values: Record<string, number> } | null : null;
    let widgetRes = !forceRefresh ? await getCache(widgetCacheKey) as { series: string[]; values: Record<string, number> } | null : null;

    if (!allRes) {
      allRes = await segmentationQuery(auth, projectId, from, to, unit, type, allWhere);
      await setCache(allCacheKey, allRes, cacheTTL);
    }
    if (!widgetRes) {
      widgetRes = await segmentationQuery(auth, projectId, from, to, unit, type, widgetWhere);
      await setCache(widgetCacheKey, widgetRes, cacheTTL);
    }

    const allDates = new Set([...allRes.series, ...widgetRes.series]);
    const series = [...allDates].sort();

    const widget: Record<string, number> = {};
    const noWidget: Record<string, number> = {};
    for (const d of series) {
      const w = widgetRes.values[d] ?? 0;
      const total = allRes.values[d] ?? 0;
      widget[d] = w;
      noWidget[d] = Math.max(0, total - w);
    }

    const data = {
      series, widget, noWidget,
      _debug: { from, to, unit, type, allSeriesLen: allRes.series.length, widgetSeriesLen: widgetRes.series.length },
    };
    await setCache(resultCacheKey, data, cacheTTL);

    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: "Mixpanel API error", detail: String(err) },
      { status: 502 },
    );
  }
}
