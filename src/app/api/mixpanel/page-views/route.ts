import { NextRequest, NextResponse } from "next/server";

/**
 * Uses the Mixpanel raw Export API (data.mixpanel.com) instead of the
 * Segmentation API. The Export API has concurrent-request limits but no
 * hourly cap, so it won't 429 after a handful of queries.
 *
 * Streams JSONL, aggregates server-side into the same shape the
 * segmentation API would return (series + values by property).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.MIXPANEL_API_SECRET;
  const username = process.env.MIXPANEL_SERVICE_ACCOUNT;
  const projectId = process.env.MIXPANEL_PROJECT_ID;
  if (!secret || !username) {
    return NextResponse.json(
      { error: "MIXPANEL_SERVICE_ACCOUNT or MIXPANEL_API_SECRET not configured" },
      { status: 500 }
    );
  }

  const params = req.nextUrl.searchParams;
  const from = params.get("from");
  const to = params.get("to");
  const on = params.get("on") || "Source Type";

  if (!from || !to) {
    return NextResponse.json(
      { error: "from and to query params are required" },
      { status: 400 }
    );
  }

  // Build Export API URL
  const url = new URL("https://data.mixpanel.com/api/2.0/export");
  if (projectId) url.searchParams.set("project_id", projectId);
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("event", '["Page View"]');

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

  // Export API returns newline-delimited JSON (one event per line)
  // Aggregate into: { series: string[], values: { [segmentValue]: { [date]: count } } }
  const values: Record<string, Record<string, number>> = {};
  const dateSet = new Set<string>();

  const lines = text.split("\n").filter(Boolean);
  for (const line of lines) {
    try {
      const evt = JSON.parse(line);
      const props = evt.properties || {};

      // Extract the date from the event timestamp
      const ts = props.time;
      const date = ts
        ? new Date(ts * 1000).toISOString().slice(0, 10)
        : null;
      if (!date) continue;

      const segmentValue = String(props[on] ?? "");
      dateSet.add(date);

      if (!values[segmentValue]) values[segmentValue] = {};
      values[segmentValue][date] = (values[segmentValue][date] ?? 0) + 1;
    } catch {
      // Skip malformed lines
    }
  }

  const series = [...dateSet].sort();

  return NextResponse.json({ data: { series, values } });
}
