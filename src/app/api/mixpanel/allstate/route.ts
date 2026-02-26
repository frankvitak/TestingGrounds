import { NextRequest, NextResponse } from "next/server";

/**
 * Two Segmentation API queries (widget vs no-widget), both cached 10 min.
 * No `on` segmentation — just filtered counts, so responses are tiny and fast.
 * With 10-min cache, worst case is 2 fresh calls per 10 min = 12/hr (well under 60).
 */

const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 10 * 60 * 1000;

async function queryMixpanel(
  username: string,
  secret: string,
  projectId: string,
  from: string,
  to: string,
  unit: string,
  type: string,
  where: string,
): Promise<{ series: string[]; values: Record<string, number> }> {
  const cacheKey = `allstate|${from}|${to}|${unit}|${type}|${where}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return cached.data as { series: string[]; values: Record<string, number> };
  }

  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("project_id", projectId);
  url.searchParams.set("event", "Page View");
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("unit", unit);
  url.searchParams.set("type", type);
  url.searchParams.set("where", where);

  const auth = Buffer.from(`${username}:${secret}`).toString("base64");
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mixpanel ${res.status}: ${text}`);
  }

  const json = await res.json();
  const series: string[] = json?.data?.series ? [...json.data.series].sort() : [];
  // Without `on`, values has a single key (the event name) → flatten
  const allValues = json?.data?.values || {};
  const flat: Record<string, number> = {};
  for (const d of series) {
    flat[d] = Object.values(allValues).reduce(
      (sum: number, seg: unknown) => sum + ((seg as Record<string, number>)[d] ?? 0),
      0,
    );
  }

  const result = { series, values: flat };
  cache.set(cacheKey, { data: result, expires: Date.now() + CACHE_TTL });
  return result;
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

  const projectId = process.env.MIXPANEL_PROJECT_ID || "";
  const baseCond = 'properties["Name"] == "Lead Sales Success Page"';
  const widgetWhere = `${baseCond} and "all_state=true" in properties["$current_url"]`;
  const noWidgetWhere = `${baseCond} and not ("all_state=true" in properties["$current_url"])`;

  try {
    const [widgetRes, noWidgetRes] = await Promise.all([
      queryMixpanel(username, secret, projectId, from, to, unit, type, widgetWhere),
      queryMixpanel(username, secret, projectId, from, to, unit, type, noWidgetWhere),
    ]);

    // Merge series
    const allDates = new Set([...widgetRes.series, ...noWidgetRes.series]);
    const series = [...allDates].sort();

    const widget: Record<string, number> = {};
    const noWidget: Record<string, number> = {};
    for (const d of series) {
      widget[d] = widgetRes.values[d] ?? 0;
      noWidget[d] = noWidgetRes.values[d] ?? 0;
    }

    return NextResponse.json({ series, widget, noWidget });
  } catch (err) {
    return NextResponse.json(
      { error: "Mixpanel API error", detail: String(err) },
      { status: 502 },
    );
  }
}
