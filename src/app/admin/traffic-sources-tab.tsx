"use client";

import { useState, useMemo, useCallback } from "react";
import { BarChart3, Loader2, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";

// ─── Colors ──────────────────────────────────────────────────────────
const CHART_COLORS = [
  "#2563eb", "#dc2626", "#16a34a", "#d97706", "#7c3aed",
  "#ec4899", "#0891b2", "#84cc16", "#f97316", "#6366f1",
  "#14b8a6", "#f43f5e", "#a855f7", "#eab308", "#06b6d4",
];

// ─── Date helpers ────────────────────────────────────────────────────
type RangePreset = "7d" | "14d" | "30d" | "90d" | "custom";

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

const RANGE_OPTIONS: { value: RangePreset; label: string }[] = [
  { value: "7d", label: "7d" },
  { value: "14d", label: "14d" },
  { value: "30d", label: "30d" },
  { value: "90d", label: "90d" },
  { value: "custom", label: "Custom" },
];

// ─── Segmentation options ────────────────────────────────────────────
const SEGMENTATION_OPTIONS = [
  { value: "Source Type", label: "Source Type" },
  { value: "Source Page", label: "Source Page" },
  { value: "Location", label: "Location" },
  { value: "Category", label: "Category" },
  { value: "Search Type", label: "Search Type" },
  { value: "Make", label: "Make" },
  { value: "Model", label: "Model" },
];

// ─── Mixpanel types ──────────────────────────────────────────────────
interface MixpanelSegmentationData {
  data: {
    series: string[];
    values: Record<string, Record<string, number>>;
  };
}

// ─── Main tab ────────────────────────────────────────────────────────
export function TrafficSourcesTab() {
  const [rangePreset, setRangePreset] = useState<RangePreset>("30d");
  const [customFrom, setCustomFrom] = useState(daysAgo(30));
  const [customTo, setCustomTo] = useState(todayStr());
  const [segmentBy, setSegmentBy] = useState("Source Type");

  const dateRange = useMemo(() => {
    if (rangePreset === "custom") return { from: customFrom, to: customTo };
    const days = { "7d": 7, "14d": 14, "30d": 30, "90d": 90 }[rangePreset];
    return { from: daysAgo(days), to: todayStr() };
  }, [rangePreset, customFrom, customTo]);

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Sticky controls bar */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-6 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="size-4 text-primary" />
            <span className="text-xs font-medium text-muted-foreground">Range:</span>
            <div className="flex gap-0.5 rounded-lg bg-muted p-0.5">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setRangePreset(opt.value)}
                  className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                    rangePreset === opt.value
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {rangePreset === "custom" && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="rounded-md border bg-background px-2 py-1 text-xs"
                />
                <span className="text-xs text-muted-foreground">–</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="rounded-md border bg-background px-2 py-1 text-xs"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Segment by:</span>
            <select
              value={segmentBy}
              onChange={(e) => setSegmentBy(e.target.value)}
              className="rounded-md border bg-background px-2 py-1.5 text-xs font-medium"
            >
              {SEGMENTATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-6 space-y-8">
        <div>
          <div className="mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Globe className="size-5 text-primary" />
              Page View Sources
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Where users come from before landing on the page, segmented by <strong>{segmentBy}</strong>
            </p>
          </div>
          <SourceChart dateRange={dateRange} segmentBy={segmentBy} />
        </div>

        <div>
          <div className="mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Globe className="size-5 text-primary" />
              Success Page Sources
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Where visitors to the <strong>/success</strong> page come from (Lead Sales Success Page), segmented by <strong>{segmentBy}</strong>
            </p>
          </div>
          <SourceChart
            dateRange={dateRange}
            segmentBy={segmentBy}
            where='properties["Name"] == "Lead Sales Success Page"'
          />
        </div>
      </div>
    </div>
  );
}

// ─── Chart + Table ───────────────────────────────────────────────────
function SourceChart({
  dateRange,
  segmentBy,
  where,
}: {
  dateRange: { from: string; to: string };
  segmentBy: string;
  where?: string;
}) {
  const [data, setData] = useState<MixpanelSegmentationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(() => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      from: dateRange.from,
      to: dateRange.to,
      on: segmentBy,
    });
    if (where) params.set("where", where);

    fetch(`/api/mixpanel/page-views?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error(`API error ${res.status}`);
        return res.json();
      })
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [dateRange.from, dateRange.to, segmentBy, where]);

  // Build ranked source list
  const sources = useMemo(() => {
    if (!data?.data?.values) return [];

    return Object.entries(data.data.values)
      .map(([name, dateValues]) => {
        const total = Object.values(dateValues).reduce((a, b) => a + b, 0);
        const days = Object.keys(dateValues).length || 1;
        return { name: name || "(direct / none)", total, avg: total / days };
      })
      .sort((a, b) => b.total - a.total);
  }, [data]);

  const grandTotal = useMemo(
    () => sources.reduce((sum, s) => sum + s.total, 0),
    [sources]
  );

  // Chart data for top 10
  const chartData = useMemo(() => {
    if (!data?.data) return { dates: [] as string[], series: [] as { name: string; color: string; values: number[] }[] };

    const dates = [...data.data.series].sort();
    const top10 = sources.slice(0, 10);

    const series = top10.map((source, i) => ({
      name: source.name,
      color: CHART_COLORS[i % CHART_COLORS.length],
      values: dates.map((d) => data.data.values[source.name === "(direct / none)" ? "" : source.name]?.[d] ?? 0),
    }));

    return { dates, series };
  }, [data, sources]);

  const W = 600;
  const H = 200;
  const PAD_L = 40;
  const PAD_R = 12;
  const PAD_T = 12;
  const PAD_B = 32;
  const chartW = W - PAD_L - PAD_R;
  const chartH = H - PAD_T - PAD_B;
  const maxVal = Math.max(1, ...chartData.series.flatMap((s) => s.values));

  if (!data && !loading && !error) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center">
        <Button size="sm" variant="outline" onClick={fetchData}>
          <BarChart3 className="size-4 mr-1.5" />
          Load Traffic Data
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
        <Loader2 className="size-4 animate-spin" />
        Loading Mixpanel data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center text-sm text-destructive">
        <p>Failed to load: {error}</p>
        <Button size="sm" variant="outline" onClick={fetchData} className="mt-2">Retry</Button>
      </div>
    );
  }

  if (sources.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        No page view data for this date range
        <div className="mt-2">
          <Button size="sm" variant="outline" onClick={fetchData}>Refresh</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Line chart (top 10) */}
      <div className="rounded-lg border p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold">Trend — Top 10 Sources</h4>
          <button
            onClick={fetchData}
            className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
          >
            ↻ Refresh
          </button>
        </div>
        <div className="flex gap-4">
          <div className="flex-1 min-w-0 overflow-x-auto">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
              {/* Y grid */}
              {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
                const y = PAD_T + chartH * (1 - pct);
                const val = Math.round(maxVal * pct);
                return (
                  <g key={pct}>
                    <line x1={PAD_L} x2={W - PAD_R} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.08} />
                    <text x={PAD_L - 6} y={y + 3} textAnchor="end" className="fill-muted-foreground" fontSize={9}>{val}</text>
                  </g>
                );
              })}

              {/* X labels */}
              {chartData.dates.map((d, i) => {
                const total = chartData.dates.length;
                const step = Math.max(1, Math.floor(total / 7));
                if (i % step !== 0 && i !== total - 1) return null;
                const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
                return (
                  <text key={d} x={x} y={H - 6} textAnchor="middle" className="fill-muted-foreground" fontSize={8}>
                    {d.slice(5)}
                  </text>
                );
              })}

              {/* Lines */}
              {chartData.series.map((s) => {
                const total = chartData.dates.length;
                const points = s.values.map((v, i) => {
                  const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
                  const y = PAD_T + chartH * (1 - v / maxVal);
                  return `${x},${y}`;
                });
                return (
                  <g key={s.name}>
                    <polyline points={points.join(" ")} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" />
                    {s.values.map((v, i) => {
                      const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
                      const y = PAD_T + chartH * (1 - v / maxVal);
                      return <circle key={i} cx={x} cy={y} r={2} fill={s.color} />;
                    })}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Legend */}
          <div className="shrink-0 w-48 space-y-1.5 pt-1">
            {chartData.series.map((s) => (
              <div key={s.name} className="flex items-start gap-2">
                <span className="size-2.5 rounded-full mt-1 shrink-0" style={{ backgroundColor: s.color }} />
                <p className="text-xs leading-tight truncate font-medium">{s.name}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Full ranked table */}
      <div className="rounded-lg border">
        <div className="px-4 py-3 border-b bg-muted/30">
          <h4 className="text-sm font-semibold">All Sources — Ranked by Volume</h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            {sources.length} unique sources · {grandTotal.toLocaleString()} total page views
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-4 py-2 font-medium w-8">#</th>
                <th className="px-4 py-2 font-medium">Source</th>
                <th className="px-4 py-2 font-medium text-right">Total</th>
                <th className="px-4 py-2 font-medium text-right">% Share</th>
                <th className="px-4 py-2 font-medium text-right">Avg/Day</th>
                <th className="px-4 py-2 font-medium w-48">Distribution</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((source, i) => {
                const pct = grandTotal > 0 ? (source.total / grandTotal) * 100 : 0;
                return (
                  <tr key={source.name} className="border-b last:border-b-0 hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-2 text-muted-foreground text-xs">{i + 1}</td>
                    <td className="px-4 py-2 font-medium truncate max-w-[300px]">{source.name}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{source.total.toLocaleString()}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{pct.toFixed(1)}%</td>
                    <td className="px-4 py-2 text-right tabular-nums">{source.avg.toFixed(1)}</td>
                    <td className="px-4 py-2">
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${Math.max(1, pct)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
