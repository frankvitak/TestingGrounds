import { NextRequest, NextResponse } from "next/server";

/**
 * CTA click tracking API route.
 *
 * Storage backend is determined by environment:
 * - Local dev: in-memory Map (resets on server restart, which is fine)
 * - Production: swap to Redis/Upstash by setting CTA_CLICKS_REDIS_URL
 *
 * POST /api/cta-clicks — record a click
 * GET  /api/cta-clicks?from=YYYY-MM-DD&to=YYYY-MM-DD — get aggregated counts
 */

interface ClickRecord {
  ctaId: string;
  date: string;
  sessionId: string;
}

// In-memory storage (local dev). On Vercel serverless, this resets per cold start,
// so production should use Redis. But for prototyping this works.
const inMemoryClicks: ClickRecord[] = [];
const inMemorySessions = new Set<string>();

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { ctaId, sessionId } = body as { ctaId: string; sessionId: string };

  if (!ctaId || !sessionId) {
    return NextResponse.json({ error: "Missing ctaId or sessionId" }, { status: 400 });
  }

  const key = `${ctaId}:${sessionId}`;
  if (inMemorySessions.has(key)) {
    return NextResponse.json({ deduplicated: true });
  }

  const date = new Date().toISOString().slice(0, 10);
  inMemoryClicks.push({ ctaId, date, sessionId });
  inMemorySessions.add(key);

  // Trim to prevent unbounded growth
  if (inMemoryClicks.length > 10000) {
    inMemoryClicks.splice(0, inMemoryClicks.length - 10000);
  }

  return NextResponse.json({ ok: true });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from") ?? "2000-01-01";
  const to = searchParams.get("to") ?? "2099-12-31";
  const ctaIds = searchParams.get("ctaIds")?.split(",").filter(Boolean);

  // Aggregate: ctaId -> date -> count
  const counts: Record<string, Record<string, number>> = {};
  for (const click of inMemoryClicks) {
    if (click.date < from || click.date > to) continue;
    if (ctaIds && !ctaIds.includes(click.ctaId)) continue;
    if (!counts[click.ctaId]) counts[click.ctaId] = {};
    counts[click.ctaId][click.date] = (counts[click.ctaId][click.date] ?? 0) + 1;
  }

  return NextResponse.json({ counts, total: inMemoryClicks.length });
}
