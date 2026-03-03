import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const CACHE_TTL = 30 * 60 * 1000; // 30 minutes
const CACHE_DIR = "/tmp/mixpanel-cache";
const CACHE_KEY = "funnel-new-car-v2";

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

// Steps 1-4 use Segmentation API (aggregate counts by OS).
// Step 5 uses Export API to intersect users from step 4 and success page.
const SEGMENTATION_STEPS: { name: string; where: string }[] = [
  { name: "Homepage - YMM", where: 'properties["Name"] == "Marketing Homepage"' },
  { name: "Trim Select", where: 'properties["Location"] == "Car Builder Referral - Trim Select"' },
  { name: "Dealer Select", where: 'properties["Location"] == "Car Builder Referral - Dealer Select"' },
  { name: "Contact / Contract", where: 'properties["Location"] == "Car Builder Referral - Contact"' },
];

function buildAuth(username: string, secret: string): string {
  return Buffer.from(`${username}:${secret}`).toString("base64");
}

async function querySegmentation(
  fromDate: string,
  toDate: string,
  auth: string,
  projectId: string,
  where: string,
): Promise<Record<string, number>> {
  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("project_id", projectId);
  url.searchParams.set("event", "Page View");
  url.searchParams.set("from_date", fromDate);
  url.searchParams.set("to_date", toDate);
  url.searchParams.set("unit", "day");
  url.searchParams.set("type", "unique");
  url.searchParams.set("on", 'properties["$os"]');
  url.searchParams.set("where", where);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mixpanel ${res.status}: ${text.slice(0, 300)}`);
  }

  const json = await res.json();
  const values = json?.data?.values ?? {};

  const osCounts: Record<string, number> = {};
  for (const [osName, dailyObj] of Object.entries(values)) {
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

// Export raw events and return a Map of distinct_id → $os
async function exportDistinctIds(
  fromDate: string,
  toDate: string,
  auth: string,
  projectId: string,
  where: string,
): Promise<Map<string, string>> {
  const url = new URL("https://data.mixpanel.com/api/2.0/export");
  url.searchParams.set("project_id", projectId);
  url.searchParams.set("from_date", fromDate);
  url.searchParams.set("to_date", toDate);
  url.searchParams.set("event", '["Page View"]');
  url.searchParams.set("where", where);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mixpanel Export ${res.status}: ${text.slice(0, 300)}`);
  }

  const text = await res.text();
  const userOs = new Map<string, string>();

  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    try {
      const evt = JSON.parse(line);
      const id = evt.properties?.distinct_id ?? evt.properties?.$device_id;
      const os = evt.properties?.["$os"] ?? "Unknown";
      if (id) userOs.set(id, os);
    } catch { /* skip malformed lines */ }
  }

  return userOs;
}

async function computeStep5(
  fromDate: string,
  toDate: string,
  auth: string,
  projectId: string,
): Promise<Record<string, number>> {
  // Fetch both sets in parallel
  const [contactUsers, successUsers] = await Promise.all([
    exportDistinctIds(fromDate, toDate, auth, projectId,
      'properties["Location"] == "Car Builder Referral - Contact"'),
    exportDistinctIds(fromDate, toDate, auth, projectId,
      'properties["Name"] == "Lead Sales Success Page"'),
  ]);

  // Intersect: only count success users who also hit the Contact step
  const osCounts: Record<string, number> = {};
  for (const [id, os] of successUsers.entries()) {
    if (contactUsers.has(id)) {
      osCounts[os] = (osCounts[os] ?? 0) + 1;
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
  const auth = buildAuth(username, secret);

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
    // Steps 1-4 via Segmentation API + Step 5 via Export intersection
    const [segResults, step5Counts] = await Promise.all([
      Promise.all(
        SEGMENTATION_STEPS.map((step) =>
          querySegmentation(fromDate, toDate, auth, projectId, step.where),
        ),
      ),
      computeStep5(fromDate, toDate, auth, projectId),
    ]);

    const steps = [
      ...SEGMENTATION_STEPS.map((step, i) => ({
        name: step.name,
        counts: segResults[i],
      })),
      { name: "Lead Success (via Contact)", counts: step5Counts },
    ];

    const data = { steps, from: fromDate, to: toDate };

    await setCache(CACHE_KEY, data);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: "Mixpanel API error", detail: String(err) },
      { status: 502 },
    );
  }
}
