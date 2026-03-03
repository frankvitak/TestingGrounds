import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const CACHE_TTL = 30 * 60 * 1000; // 30 minutes
const CACHE_DIR = "/tmp/mixpanel-cache";
const CACHE_KEY = "funnel-new-car-v1";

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

async function setCache(key: string, data: unknown): Promise<void> {
  const entry = { data, expires: Date.now() + CACHE_TTL };
  memCache.set(key, entry);
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(
      path.join(CACHE_DIR, encodeURIComponent(key) + ".json"),
      JSON.stringify(entry),
    );
  } catch { /* ok */ }
}

const FUNNEL_STEPS: { name: string; event: string; where?: string }[] = [
  { name: "Selected New on Home Page", event: "Selected New on Home Page" },
  { name: "Viewed Vehicle Detail Page", event: "Viewed Vehicle Detail Page", where: 'properties["vehicle_condition"] == "new"' },
  { name: "Started Build & Price", event: "Started Build & Price" },
  { name: "Submitted Lead Form", event: "Submitted Lead Form", where: 'properties["vehicle_condition"] == "new"' },
  { name: "Completed Purchase", event: "Completed Purchase", where: 'properties["vehicle_condition"] == "new"' },
];

async function querySegmentation(
  event: string,
  fromDate: string,
  toDate: string,
  username: string,
  secret: string,
  projectId: string,
  where?: string,
): Promise<Record<string, number>> {
  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("project_id", projectId);
  url.searchParams.set("event", event);
  url.searchParams.set("from_date", fromDate);
  url.searchParams.set("to_date", toDate);
  url.searchParams.set("unit", "day");
  url.searchParams.set("type", "unique");
  url.searchParams.set("on", 'properties["$os"]');
  if (where) url.searchParams.set("where", where);

  const auth = Buffer.from(`${username}:${secret}`).toString("base64");
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mixpanel ${res.status}: ${text.slice(0, 300)}`);
  }

  const json = await res.json();
  const values = json?.data?.values ?? {};
  const eventValues = values[Object.keys(values)[0]] ?? {};

  // Sum daily values per OS across the 7-day window
  const osCounts: Record<string, number> = {};
  for (const [osName, dailyObj] of Object.entries(eventValues)) {
    const dailyCounts = dailyObj as Record<string, number>;
    let total = 0;
    for (const count of Object.values(dailyCounts)) {
      total += count;
    }
    if (total > 0) {
      osCounts[osName] = total;
    }
  }

  return osCounts;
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
  const projectId = process.env.MIXPANEL_PROJECT_ID || "";

  const forceRefresh = req.nextUrl.searchParams.get("refresh") === "1";

  if (!forceRefresh) {
    const cached = await getCache(CACHE_KEY);
    if (cached) return NextResponse.json(cached);
  }

  // Rolling 7-day window
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - 6);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const fromDate = fmt(from);
  const toDate = fmt(to);

  try {
    const results = await Promise.all(
      FUNNEL_STEPS.map((step) =>
        querySegmentation(step.event, fromDate, toDate, username, secret, projectId, step.where),
      ),
    );

    const data = {
      steps: FUNNEL_STEPS.map((step, i) => ({
        name: step.name,
        counts: results[i],
      })),
      from: fromDate,
      to: toDate,
    };

    await setCache(CACHE_KEY, data);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: "Mixpanel API error", detail: String(err) },
      { status: 502 },
    );
  }
}
