import { NextRequest, NextResponse } from "next/server";

/**
 * Two Segmentation API queries — one for widget, one for no-widget.
 * Uses only `where` (no `on`) since where+on together causes where to be ignored.
 * 30-min per-query cache → max 2 fresh calls per 30 min.
 */

const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 30 * 60 * 1000;

async function queryMixpanel(
  auth: string,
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
  const auth = Buffer.from(`${username}:${secret}`).toString("base64");

  // Two queries, where-only (no on), each independently cached
  const widgetWhere = '"my.caredge.com/success" in properties["$current_url"] and "all_state=true" in properties["$current_url"]';
  const noWidgetWhere = '"my.caredge.com/success" in properties["$current_url"] and not ("all_state=true" in properties["$current_url"])';

  try {
    const [widgetRes, noWidgetRes] = await Promise.all([
      queryMixpanel(auth, projectId, from, to, unit, type, widgetWhere),
      queryMixpanel(auth, projectId, from, to, unit, type, noWidgetWhere),
    ]);

    const allDates = new Set([...widgetRes.series, ...noWidgetRes.series]);
    const series = [...allDates].sort();

    const widget: Record<string, number> = {};
    const noWidget: Record<string, number> = {};
    for (const d of series) {
      widget[d] = widgetRes.values[d] ?? 0;
      noWidget[d] = noWidgetRes.values[d] ?? 0;
    }

    const wTotal = Object.values(widget).reduce((a, b) => a + b, 0);
    const nwTotal = Object.values(noWidget).reduce((a, b) => a + b, 0);

    return NextResponse.json({
      series,
      widget,
      noWidget,
      _debug: { widgetTotal: wTotal, noWidgetTotal: nwTotal },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Mixpanel API error", detail: String(err) },
      { status: 502 },
    );
  }
}
