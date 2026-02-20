import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const secret = process.env.MIXPANEL_API_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "MIXPANEL_API_SECRET not configured" }, { status: 500 });
  }

  const params = req.nextUrl.searchParams;
  const from = params.get("from");
  const to = params.get("to");
  const on = params.get("on") || "Name";
  const where = params.get("where");

  if (!from || !to) {
    return NextResponse.json({ error: "from and to query params are required" }, { status: 400 });
  }

  const url = new URL("https://mixpanel.com/api/2.0/segmentation");
  url.searchParams.set("event", "CTA Clicked");
  url.searchParams.set("from_date", from);
  url.searchParams.set("to_date", to);
  url.searchParams.set("on", `properties["${on}"]`);
  if (where) {
    url.searchParams.set("where", where);
  }

  const auth = Buffer.from(`${secret}:`).toString("base64");

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json({ error: "Mixpanel API error", detail: text }, { status: res.status });
  }

  const data = await res.json();
  return NextResponse.json(data);
}
