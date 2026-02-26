import { NextRequest, NextResponse } from "next/server";

/**
 * Two queries using only `on` (boolean segmentation) — no `where`.
 * The `where` param appears broken on this project, but `on` with `in` works.
 * Each query produces true/false buckets; we only use the "true" bucket.
 * 30-min per-query cache → max 2 fresh calls per 30 min.
 */

const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 30 * 60 * 1000;

interface BucketResult {
  series: string[];
  trueValues: Record<string, number>;
  trueTotal: number;
}

async function queryBooleanOn(
  auth: string,
  projectId: string,
  from: string,
  to: string,
  unit: string,
  type: string,
  onExpr: string,
  cacheTag: string,
): Promise<BucketResult> {
  const cacheKey = `allstate|${cacheTag}|${from}|${to}|${unit}|${type}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return cached.data as BucketResult;
  }

  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("project_id", projectId);
  url.searchParams.set("event", "Page View");
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("unit", unit);
  url.searchParams.set("type", type);
  url.searchParams.set("on", onExpr);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mixpanel ${res.status}: ${text.slice(0, 300)}`);
  }

  const json = await res.json();
  const series: string[] = json?.data?.series ? [...json.data.series].sort() : [];
  const values: Record<string, Record<string, number>> = json?.data?.values || {};

  // Find the "true" / "1" bucket
  const trueBucket = values["true"] || values["1"] || values["True"] || {};
  const trueValues: Record<string, number> = {};
  let trueTotal = 0;
  for (const d of series) {
    const v = trueBucket[d] ?? 0;
    trueValues[d] = v;
    trueTotal += v;
  }

  const result: BucketResult = { series, trueValues, trueTotal };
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

  // Query 1: success page WITH all_state=true (widget auto-opened)
  const widgetOn = '"my.caredge.com/success" in properties["$current_url"] and "all_state=true" in properties["$current_url"]';
  // Query 2: success page (all visits — widget total minus this = no widget)
  const successOn = '"my.caredge.com/success" in properties["$current_url"]';

  try {
    const [widgetRes, successRes] = await Promise.all([
      queryBooleanOn(auth, projectId, from, to, unit, type, widgetOn, "widget"),
      queryBooleanOn(auth, projectId, from, to, unit, type, successOn, "success"),
    ]);

    // Merge series
    const allDates = new Set([...widgetRes.series, ...successRes.series]);
    const series = [...allDates].sort();

    const widget: Record<string, number> = {};
    const noWidget: Record<string, number> = {};
    for (const d of series) {
      const w = widgetRes.trueValues[d] ?? 0;
      const total = successRes.trueValues[d] ?? 0;
      widget[d] = w;
      noWidget[d] = Math.max(0, total - w);
    }

    const wTotal = Object.values(widget).reduce((a, b) => a + b, 0);
    const nwTotal = Object.values(noWidget).reduce((a, b) => a + b, 0);

    return NextResponse.json({
      series,
      widget,
      noWidget,
      _debug: { widgetTotal: wTotal, noWidgetTotal: nwTotal, successTotal: successRes.trueTotal },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Mixpanel API error", detail: String(err) },
      { status: 502 },
    );
  }
}
