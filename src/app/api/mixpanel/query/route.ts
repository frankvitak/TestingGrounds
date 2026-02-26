import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

/**
 * Generic single-series Mixpanel Segmentation query.
 * Accepts `event`, `where`, `from`, `to`, `unit`, `type`.
 * Returns { series: string[], values: Record<string, number> }.
 * File-based + in-memory cache.
 */

const CACHE_TTL_DAY = 30 * 60 * 1000;
const CACHE_TTL_HOUR = 5 * 60 * 1000;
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

async function setCache(key: string, data: unknown, ttl: number): Promise<void> {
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
  const event = params.get("event") || "Page View";
  const where = params.get("where") || "";
  const unit = params.get("unit") || "day";
  const type = params.get("type") || "general";

  if (!from || !to) {
    return NextResponse.json({ error: "from and to are required" }, { status: 400 });
  }

  const forceRefresh = params.get("refresh") === "1";
  const cacheTTL = unit === "hour" ? CACHE_TTL_HOUR : CACHE_TTL_DAY;
  const cacheKey = `mpq-v1|${event}|${where}|${from}|${to}|${unit}|${type}`;

  if (!forceRefresh) {
    const cached = await getCache(cacheKey);
    if (cached) return NextResponse.json(cached);
  }

  const projectId = process.env.MIXPANEL_PROJECT_ID || "";
  const auth = Buffer.from(`${username}:${secret}`).toString("base64");

  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("project_id", projectId);
  url.searchParams.set("event", event);
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("unit", unit);
  url.searchParams.set("type", type);
  if (where) url.searchParams.set("where", where);

  try {
    const res = await fetch(url.toString(), {
      headers: { Authorization: `Basic ${auth}` },
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Mixpanel ${res.status}: ${text.slice(0, 300)}`);
    }

    const json = await res.json();
    const series: string[] = json?.data?.series ? [...json.data.series].sort() : [];
    const allValues = json?.data?.values || {};

    const values: Record<string, number> = {};
    for (const d of series) {
      values[d] = Object.values(allValues).reduce(
        (sum: number, seg: unknown) => sum + ((seg as Record<string, number>)[d] ?? 0),
        0,
      );
    }

    const data = { series, values };
    await setCache(cacheKey, data, cacheTTL);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: "Mixpanel API error", detail: String(err) },
      { status: 502 },
    );
  }
}
