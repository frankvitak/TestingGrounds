import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

/**
 * Single Segmentation API query for Allstate dashboard.
 * Filters to Lead Sales Success Page, segments by whether URL has all_state=true.
 * File-based cache (survives deploys) + in-memory fallback. 30-min TTL.
 */

const CACHE_TTL = 30 * 60 * 1000;
const CACHE_DIR = "/tmp/mixpanel-cache";

// In-memory cache (fast path)
const memCache = new Map<string, { data: unknown; expires: number }>();

async function getCache(key: string): Promise<unknown | null> {
  // Check memory first
  const mem = memCache.get(key);
  if (mem && mem.expires > Date.now()) return mem.data;

  // Check filesystem
  try {
    const filePath = path.join(CACHE_DIR, encodeURIComponent(key) + ".json");
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    if (parsed.expires > Date.now()) {
      memCache.set(key, parsed); // warm memory
      return parsed.data;
    }
  } catch {
    // no cache file
  }
  return null;
}

async function setCache(key: string, data: unknown): Promise<void> {
  const entry = { data, expires: Date.now() + CACHE_TTL };
  memCache.set(key, entry);

  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    const filePath = path.join(CACHE_DIR, encodeURIComponent(key) + ".json");
    await fs.writeFile(filePath, JSON.stringify(entry));
  } catch {
    // filesystem write failed, memory cache still works
  }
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
  const cacheKey = `allstate|${from}|${to}|${unit}|${type}`;
  if (!forceRefresh) {
    const cached = await getCache(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }
  }

  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("project_id", process.env.MIXPANEL_PROJECT_ID || "");
  url.searchParams.set("event", "Page View");
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("unit", unit);
  url.searchParams.set("type", type);
  url.searchParams.set("where", 'properties["Name"] == "Lead Sales Success Page"');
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
  const series: string[] = json?.data?.series ? [...json.data.series].sort() : [];
  const values: Record<string, Record<string, number>> = json?.data?.values || {};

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

  const data = { series, widget, noWidget };
  await setCache(cacheKey, data);

  return NextResponse.json(data);
}
