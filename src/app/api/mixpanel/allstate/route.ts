import { NextRequest, NextResponse } from "next/server";

/**
 * Uses Mixpanel JQL (POST /api/2.0/jql) which runs JavaScript server-side.
 * Single query returns both widget and no-widget buckets grouped by time.
 * Bypasses the broken `where` parameter in the Segmentation API.
 * 30-min cache, 1 API call per load.
 */

const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 30 * 60 * 1000;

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

  const cacheKey = `allstate-jql|${from}|${to}|${unit}|${type}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return NextResponse.json(cached.data);
  }

  const isUnique = type === "unique";
  const isHourly = unit === "hour";

  // JQL script: filter to success page URLs, group by time bucket + widget/no-widget
  const script = `
function main() {
  var events = Events({
    from_date: "${from}",
    to_date: "${to}",
    event_selectors: [{ event: "Page View" }]
  })
  .filter(function(e) {
    return e.properties.Name === "Lead Sales Success Page";
  });

  ${isUnique ? `
  // Unique: dedupe by user per bucket+type combo
  return events
    .groupByUser(
      [
        function(e) {
          var d = new Date(e.time);
          ${isHourly
            ? 'var pad = function(n) { return n < 10 ? "0" + n : "" + n; }; return d.getUTCFullYear() + "-" + pad(d.getUTCMonth()+1) + "-" + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + ":00:00";'
            : 'var pad = function(n) { return n < 10 ? "0" + n : "" + n; }; return d.getUTCFullYear() + "-" + pad(d.getUTCMonth()+1) + "-" + pad(d.getUTCDate());'
          }
        },
        function(e) {
          return e.properties["$current_url"].indexOf("all_state=true") !== -1 ? "widget" : "no_widget";
        }
      ],
      mixpanel.reducer.null()
    )
    .groupBy(
      [
        function(row) { return row.key[1]; },
        function(row) { return row.key[2]; }
      ],
      mixpanel.reducer.count()
    );
  ` : `
  // Total: count all events
  return events
    .groupBy(
      [
        function(e) {
          var d = new Date(e.time);
          ${isHourly
            ? 'var pad = function(n) { return n < 10 ? "0" + n : "" + n; }; return d.getUTCFullYear() + "-" + pad(d.getUTCMonth()+1) + "-" + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + ":00:00";'
            : 'var pad = function(n) { return n < 10 ? "0" + n : "" + n; }; return d.getUTCFullYear() + "-" + pad(d.getUTCMonth()+1) + "-" + pad(d.getUTCDate());'
          }
        },
        function(e) {
          return e.properties["$current_url"].indexOf("all_state=true") !== -1 ? "widget" : "no_widget";
        }
      ],
      mixpanel.reducer.count()
    );
  `}
}
`;

  const auth = Buffer.from(`${username}:${secret}`).toString("base64");

  const res = await fetch("https://mixpanel.com/api/2.0/jql", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      project_id: process.env.MIXPANEL_PROJECT_ID || "",
      script,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json(
      { error: "Mixpanel JQL error", detail: text.slice(0, 500) },
      { status: res.status },
    );
  }

  const rows: { key: [string, string]; value: number }[] = await res.json();

  // Parse JQL response into widget/noWidget time series
  const widgetMap = new Map<string, number>();
  const noWidgetMap = new Map<string, number>();

  for (const row of rows) {
    const [bucket, type_] = row.key;
    const target = type_ === "widget" ? widgetMap : noWidgetMap;
    target.set(bucket, (target.get(bucket) ?? 0) + row.value);
  }

  const allDates = new Set([...widgetMap.keys(), ...noWidgetMap.keys()]);
  const series = [...allDates].sort();

  const widget: Record<string, number> = {};
  const noWidget: Record<string, number> = {};
  for (const d of series) {
    widget[d] = widgetMap.get(d) ?? 0;
    noWidget[d] = noWidgetMap.get(d) ?? 0;
  }

  const wTotal = Object.values(widget).reduce((a, b) => a + b, 0);
  const nwTotal = Object.values(noWidget).reduce((a, b) => a + b, 0);

  const data = {
    series,
    widget,
    noWidget,
    _debug: { widgetTotal: wTotal, noWidgetTotal: nwTotal, rowCount: rows.length },
  };
  cache.set(cacheKey, { data, expires: Date.now() + CACHE_TTL });

  return NextResponse.json(data);
}
