"use client";

import { useState, useMemo, useCallback } from "react";
import { BarChart3, Loader2, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";

// ─── Go-live marker: Feb 25 2025 at noon ─────────────────────────────
const GO_LIVE = "2025-02-25T12:00:00";
const FROM_DATE = "2025-02-25";

type TimeUnit = "hour" | "day";
type CountType = "unique" | "general";

// ─── Mixpanel query definitions ─────────────────────────────────────
const QUERIES = {
  withWidget: {
    event: "Page View",
    where: 'properties["Name"] == "Lead Sales Success Page" and properties["Current URL"] contains "all_state=true"',
    label: "Widget Auto-Opened",
    color: "#2563eb",
  },
  withoutWidget: {
    event: "Page View",
    where: 'properties["Name"] == "Lead Sales Success Page" and not (properties["Current URL"] contains "all_state=true")',
    label: "No Widget (organic)",
    color: "#94a3b8",
  },
} as const;

// ─── Mixpanel types ─────────────────────────────────────────────────
interface MixpanelSegmentationData {
  data: {
    series: string[];
    values: Record<string, Record<string, number>>;
  };
}

interface SeriesData {
  series: string[];
  values: number[];
  total: number;
}

// ─── Main tab ───────────────────────────────────────────────────────
export function AllstateTab() {
  const [unit, setUnit] = useState<TimeUnit>("hour");
  const [countType, setCountType] = useState<CountType>("unique");
  const [withWidget, setWithWidget] = useState<SeriesData | null>(null);
  const [withoutWidget, setWithoutWidget] = useState<SeriesData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(() => {
    setLoading(true);
    setError(null);
    const to = new Date().toISOString().slice(0, 10);

    const fetchOne = (q: { event: string; where: string }) => {
      const params = new URLSearchParams({
        from: FROM_DATE,
        to,
        event: q.event,
        where: q.where,
        unit,
        type: countType,
      });
      return fetch(`/api/mixpanel/allstate?${params}`)
        .then((res) => {
          if (!res.ok) throw new Error(`API error ${res.status}`);
          return res.json() as Promise<MixpanelSegmentationData>;
        })
        .then((json): SeriesData => {
          const series = json?.data?.series ? [...json.data.series].sort() : [];
          const values = series.map((d) =>
            Object.values(json?.data?.values || {}).reduce(
              (sum, seg) => sum + (seg[d] ?? 0), 0
            )
          );
          return { series, values, total: values.reduce((a, b) => a + b, 0) };
        });
    };

    Promise.all([fetchOne(QUERIES.withWidget), fetchOne(QUERIES.withoutWidget)])
      .then(([w, wo]) => {
        setWithWidget(w);
        setWithoutWidget(wo);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [unit, countType]);

  const hasData = withWidget !== null && withoutWidget !== null;
  const totalAll = (withWidget?.total ?? 0) + (withoutWidget?.total ?? 0);
  const widgetTotal = withWidget?.total ?? 0;
  const widgetPct = totalAll > 0 ? ((widgetTotal / totalAll) * 100).toFixed(1) : "0.0";

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Sticky controls */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-6 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="size-4 text-primary" />
            <span className="text-xs font-medium text-muted-foreground">Granularity:</span>
            <ToggleGroup
              options={[["hour", "Hourly"], ["day", "Daily"]] as const}
              value={unit}
              onChange={setUnit}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Count:</span>
            <ToggleGroup
              options={[["unique", "Unique"], ["general", "Total"]] as const}
              value={countType}
              onChange={setCountType}
            />
          </div>
          <Button size="sm" variant="outline" onClick={fetchData} disabled={loading}>
            {loading ? <Loader2 className="size-3.5 mr-1.5 animate-spin" /> : <BarChart3 className="size-3.5 mr-1.5" />}
            Load Data
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-6 space-y-6">
        {/* Header */}
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Building2 className="size-5 text-primary" />
            Allstate Widget — Success Page
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            Since Feb 25, 2025 · {countType === "unique" ? "Unique users" : "Total events"}
          </p>
        </div>

        {/* KPI cards */}
        {hasData && (
          <div className="grid grid-cols-3 gap-3">
            <KpiCard
              label="Total Success Page"
              value={totalAll}
              sub="All visitors"
            />
            <KpiCard
              label="Widget Auto-Opened"
              value={widgetTotal}
              sub={`${widgetPct}% of total`}
              highlight
            />
            <KpiCard
              label="No Widget"
              value={withoutWidget?.total ?? 0}
              sub={`${totalAll > 0 ? (((withoutWidget?.total ?? 0) / totalAll) * 100).toFixed(1) : "0.0"}% of total`}
            />
          </div>
        )}

        {/* Chart */}
        {!hasData && !loading && !error && (
          <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            Click <strong>Load Data</strong> to fetch widget performance data
          </div>
        )}

        {loading && (
          <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
            <Loader2 className="size-4 animate-spin" />
            Loading Mixpanel data...
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center text-sm text-destructive">
            <p>Failed to load: {error}</p>
            <Button size="sm" variant="outline" onClick={fetchData} className="mt-2">Retry</Button>
          </div>
        )}

        {hasData && !loading && !error && (
          <OverlayChart
            withWidget={withWidget}
            withoutWidget={withoutWidget}
            unit={unit}
            onRefresh={fetchData}
          />
        )}
      </div>
    </div>
  );
}

// ─── Toggle Group ───────────────────────────────────────────────────
function ToggleGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-0.5 rounded-lg bg-muted p-0.5">
      {options.map(([val, label]) => (
        <button
          key={val}
          onClick={() => onChange(val)}
          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
            value === val
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// ─── KPI Card ───────────────────────────────────────────────────────
function KpiCard({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: number;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div className={`rounded-lg border p-4 text-center ${highlight ? "border-primary/40 bg-primary/5" : ""}`}>
      <p className={`text-2xl font-bold tabular-nums ${highlight ? "text-primary" : ""}`}>
        {value.toLocaleString()}
      </p>
      <p className="text-xs font-medium text-muted-foreground mt-1">{label}</p>
      <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>
    </div>
  );
}

// ─── Overlay Chart ──────────────────────────────────────────────────
function OverlayChart({
  withWidget,
  withoutWidget,
  unit,
  onRefresh,
}: {
  withWidget: SeriesData;
  withoutWidget: SeriesData;
  unit: TimeUnit;
  onRefresh: () => void;
}) {
  // Merge both series onto a shared timeline
  const allDates = useMemo(() => {
    const set = new Set([...withWidget.series, ...withoutWidget.series]);
    return [...set].sort();
  }, [withWidget, withoutWidget]);

  const widgetMap = useMemo(() => {
    const m = new Map<string, number>();
    withWidget.series.forEach((d, i) => m.set(d, withWidget.values[i]));
    return m;
  }, [withWidget]);

  const noWidgetMap = useMemo(() => {
    const m = new Map<string, number>();
    withoutWidget.series.forEach((d, i) => m.set(d, withoutWidget.values[i]));
    return m;
  }, [withoutWidget]);

  const widgetValues = allDates.map((d) => widgetMap.get(d) ?? 0);
  const noWidgetValues = allDates.map((d) => noWidgetMap.get(d) ?? 0);

  const W = 640;
  const H = 220;
  const PAD_L = 40;
  const PAD_R = 12;
  const PAD_T = 16;
  const PAD_B = 38;
  const chartW = W - PAD_L - PAD_R;
  const chartH = H - PAD_T - PAD_B;
  const maxVal = Math.max(1, ...widgetValues, ...noWidgetValues);
  const total = allDates.length;

  // Go-live position
  const goLiveIdx = useMemo(() => {
    if (unit === "hour") return allDates.findIndex((s) => s >= GO_LIVE);
    return allDates.findIndex((s) => s >= "2025-02-25");
  }, [allDates, unit]);

  const goLiveX = goLiveIdx >= 0
    ? PAD_L + (total === 1 ? chartW / 2 : (goLiveIdx / (total - 1)) * chartW)
    : null;

  const formatLabel = (s: string) => {
    if (unit === "hour") {
      const d = new Date(s);
      if (isNaN(d.getTime())) return s.slice(5);
      return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
    }
    return s.slice(5);
  };

  const makePath = (vals: number[]) =>
    vals.map((v, i) => {
      const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
      const y = PAD_T + chartH * (1 - v / maxVal);
      return `${x},${y}`;
    }).join(" ");

  const lines: { label: string; color: string; values: number[]; total: number }[] = [
    { label: QUERIES.withWidget.label, color: QUERIES.withWidget.color, values: widgetValues, total: withWidget.total },
    { label: QUERIES.withoutWidget.label, color: QUERIES.withoutWidget.color, values: noWidgetValues, total: withoutWidget.total },
  ];

  return (
    <div className="rounded-lg border p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h4 className="text-sm font-semibold">Success Page Traffic — Widget vs No Widget</h4>
          <p className="text-xs text-muted-foreground">{unit === "hour" ? "Hourly" : "Daily"} breakdown since go-live</p>
        </div>
        <button
          onClick={onRefresh}
          className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
        >
          ↻ Refresh
        </button>
      </div>

      <div className="flex gap-4">
        {/* SVG */}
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

            {/* Go-live line */}
            {goLiveX !== null && (
              <g>
                <line x1={goLiveX} x2={goLiveX} y1={PAD_T} y2={PAD_T + chartH} stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="4 3" />
                <text x={goLiveX + 4} y={PAD_T + 10} fontSize={7} className="fill-amber-500" fontWeight={600}>GO LIVE</text>
              </g>
            )}

            {/* X labels */}
            {allDates.map((d, i) => {
              const labelCount = unit === "hour" ? 8 : 7;
              const step = Math.max(1, Math.floor(total / labelCount));
              if (i % step !== 0 && i !== total - 1) return null;
              const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
              return (
                <text key={d} x={x} y={H - 6} textAnchor="middle" className="fill-muted-foreground" fontSize={7}>
                  {formatLabel(d)}
                </text>
              );
            })}

            {/* Lines */}
            {lines.map((line) => (
              <g key={line.label}>
                <polyline points={makePath(line.values)} fill="none" stroke={line.color} strokeWidth={2} strokeLinejoin="round" />
                {total <= 100 && line.values.map((v, i) => {
                  const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
                  const y = PAD_T + chartH * (1 - v / maxVal);
                  return <circle key={i} cx={x} cy={y} r={total > 50 ? 1.5 : 2.5} fill={line.color} />;
                })}
              </g>
            ))}
          </svg>
        </div>

        {/* Legend */}
        <div className="shrink-0 w-40 space-y-4 pt-2">
          {lines.map((line) => (
            <div key={line.label} className="flex items-start gap-2">
              <span className="size-2.5 rounded-full mt-1 shrink-0" style={{ backgroundColor: line.color }} />
              <div className="min-w-0">
                <p className="text-xs font-semibold leading-tight">{line.label}</p>
                <p className="text-lg font-bold tabular-nums">{line.total.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">
                  {total > 0 ? (line.total / total).toFixed(1) : "0"} avg/{unit === "hour" ? "hr" : "day"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
