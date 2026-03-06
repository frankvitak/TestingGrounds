"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { BarChart3, Loader2, TrendingUp, Users, Eye, MousePointerClick } from "lucide-react";
import { Button } from "@/components/ui/button";

// ─── Key timestamps ──────────────────────────────────────────────────
// Mixpanel returns hourly keys in the PROJECT's timezone (US/Eastern),
// NOT UTC. So noon EST = "2026-02-25 12:00:00" directly.
const START_EST = "2026-02-25 12:00:00";
// Autochecked: Feb 26, 2026 10:00 AM EST
const AUTOCHECKED_EST = "2026-02-26 10:00:00";
const FROM_DATE = "2026-02-25";
// VDP CTA go-live: Mar 5, 2026 2:00 PM EST
const VDP_START_EST = "2026-03-05 14:00:00";

type TimeUnit = "hour" | "day";
type CountType = "unique" | "general";
type TimeFilter = "all" | "before" | "after";

// ─── API response shape ─────────────────────────────────────────────
interface AllstateResponse {
  series: string[];
  widget: Record<string, number>;
  noWidget: Record<string, number>;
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
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");
  const [rawWithWidget, setRawWithWidget] = useState<SeriesData | null>(null);
  const [rawWithoutWidget, setRawWithoutWidget] = useState<SeriesData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [hasLoaded, setHasLoaded] = useState(false);

  // Always fetch hourly data — daily is derived client-side
  const fetchData = useCallback((forceRefresh = false) => {
    setLoading(true);
    setError(null);
    const to = "2026-12-31";

    const params = new URLSearchParams({
      from: FROM_DATE,
      to,
      event: "Page View",
      unit: "hour",
      type: countType,
    });
    if (forceRefresh) params.set("refresh", "1");

    fetch(`/api/mixpanel/allstate?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error(`API error ${res.status}`);
        return res.json() as Promise<AllstateResponse>;
      })
      .then((json) => {
        const rawSeries = json.series || [];

        const startNorm = START_EST.replace("T", " ");
        const todayStr = new Date().toISOString().slice(0, 10);
        const series = rawSeries.filter((d) => {
          const norm = d.replace("T", " ");
          return norm >= startNorm && norm.slice(0, 10) <= todayStr;
        });

        const toSD = (buckets: Record<string, number>): SeriesData => {
          const values = series.map((d) => buckets[d] ?? 0);
          return { series, values, total: values.reduce((a, b) => a + b, 0) };
        };

        setRawWithWidget(trimTrailingZeros(toSD(json.widget || {})));
        setRawWithoutWidget(trimTrailingZeros(toSD(json.noWidget || {})));
        setHasLoaded(true);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [countType]);

  // Auto-load on mount
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-fetch when countType changes (unique vs total requires different Mixpanel query)
  useEffect(() => {
    if (hasLoaded) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countType]);

  // Aggregate hourly data into daily totals
  const withWidget = useMemo(() => {
    if (!rawWithWidget) return null;
    const aggregated = unit === "day" ? aggregateToDaily(rawWithWidget) : rawWithWidget;
    return applyTimeFilter(aggregated, timeFilter, unit);
  }, [rawWithWidget, timeFilter, unit]);

  const withoutWidget = useMemo(() => {
    if (!rawWithoutWidget) return null;
    const aggregated = unit === "day" ? aggregateToDaily(rawWithoutWidget) : rawWithoutWidget;
    return applyTimeFilter(aggregated, timeFilter, unit);
  }, [rawWithoutWidget, timeFilter, unit]);

  const hasData = withWidget !== null && withoutWidget !== null;
  const totalAll = (withWidget?.total ?? 0) + (withoutWidget?.total ?? 0);
  const widgetTotal = withWidget?.total ?? 0;
  const noWidgetTotal = withoutWidget?.total ?? 0;
  const widgetPct = totalAll > 0 ? ((widgetTotal / totalAll) * 100).toFixed(1) : "0.0";
  const noWidgetPct = totalAll > 0 ? ((noWidgetTotal / totalAll) * 100).toFixed(1) : "0.0";

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Frozen: Allstate header */}
      <div className="shrink-0 bg-[#00205b] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/allstate-logo-white.png" alt="Allstate" className="h-7 w-auto" />
          <div className="h-6 w-px bg-white/20" />
          <div>
            <h3 className="text-white font-bold text-base">Widget Performance</h3>
            <p className="text-white/60 text-xs mt-0.5">
              Lead Sales Success Page · Since Feb 25, 2026 12:00 PM EST
            </p>
          </div>
        </div>
        {hasData && (
          <span className="text-[10px] text-white/50 uppercase tracking-wider font-medium">
            {countType === "unique" ? "Unique Users" : "Total Events"}
          </span>
        )}
      </div>

      {/* Frozen: Granularity controls */}
      <div className="shrink-0 bg-background/95 backdrop-blur-sm border-b px-6 py-3">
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
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {/* VDP CTA clicks — top chart */}
        <SingleMetricChart
          title="VDP CTA Clicks"
          description="Users who clicked the Allstate CTA on a Vehicle Detail Page"
          icon={<MousePointerClick className="size-5 text-orange-500" />}
          color="#f97316"
          where='properties["Location"] == "VDP" and properties["Name"] == "Allstate"'
          event="CTA"
          unit={unit}
          countType={countType}
          startEst={VDP_START_EST}
        />

        {/* Refresh control — right-aligned */}
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={() => fetchData(true)}
            disabled={loading}
            className="text-[10px] text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30"
          >
            {loading ? <Loader2 className="size-3 animate-spin inline mr-1" /> : null}
            Force Refresh
          </button>
        </div>

        {hasData && (
          <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-4 items-stretch">
            <KpiCard
              icon={<Users className="size-4" />}
              label="Total Visitors"
              value={totalAll}
              sub="Success page views"
              color="slate"
            />
            <KpiCard
              icon={<Eye className="size-4" />}
              label="Widget Auto-Opened"
              value={widgetTotal}
              sub={`${widgetPct}% of visitors`}
              color="blue"
              highlight
            />
            <KpiCard
              icon={<TrendingUp className="size-4" />}
              label="No Widget"
              value={noWidgetTotal}
              sub={`${noWidgetPct}% of visitors`}
              color="gray"
            />
            <DonutChart
              widgetTotal={widgetTotal}
              noWidgetTotal={noWidgetTotal}
              widgetPct={parseFloat(widgetPct)}
              noWidgetPct={parseFloat(noWidgetPct)}
            />
          </div>
        )}

        {/* States */}
        {!hasData && !loading && !error && (
          <div className="rounded-xl border-2 border-dashed p-12 text-center">
            <Loader2 className="size-6 animate-spin text-primary mx-auto mb-3" />
            <p className="text-sm font-medium text-muted-foreground">Loading widget performance…</p>
          </div>
        )}
        {loading && (
          <div className="rounded-xl border-2 border-dashed p-12 text-center">
            <Loader2 className="size-6 animate-spin text-primary mx-auto mb-3" />
            <p className="text-sm font-medium text-muted-foreground">Fetching data from Mixpanel…</p>
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <p className="text-sm font-medium text-destructive">Failed to load data</p>
            <p className="text-xs text-destructive/70 mt-1">{error}</p>
            <Button size="sm" variant="outline" onClick={() => fetchData()} className="mt-3">Retry</Button>
          </div>
        )}

        {hasData && !loading && !error && (
          <OverlayChart
            withWidget={withWidget}
            withoutWidget={withoutWidget}
            unit={unit}
            onRefresh={() => fetchData()}
            timeFilter={timeFilter}
            onTimeFilterChange={setTimeFilter}
          />
        )}

        {/* Ad Clicks chart — independent data loading */}
        <SingleMetricChart
          title="Ad Click-throughs"
          description="Users who didn't select Allstate during referral, then clicked the ad on success page"
          icon={<MousePointerClick className="size-5 text-primary" />}
          color="#16a34a"
          where='properties["Location"] == "Success Page" and properties["Name"] == "Allstate" and not "all_state=true" in properties["$current_url"]'
          event="CTA"
          unit={unit}
          countType={countType}
        />
      </div>
    </div>
  );
}

// ─── Aggregate hourly → daily ───────────────────────────────────────
function aggregateToDaily(data: SeriesData): SeriesData {
  const dayMap = new Map<string, number>();
  data.series.forEach((s, i) => {
    const day = s.slice(0, 10); // "2026-02-25 13:00:00" → "2026-02-25"
    dayMap.set(day, (dayMap.get(day) ?? 0) + data.values[i]);
  });
  const series = [...dayMap.keys()].sort();
  const values = series.map((d) => dayMap.get(d)!);
  return { series, values, total: values.reduce((a, b) => a + b, 0) };
}

// ─── Time filter helper ─────────────────────────────────────────────
function applyTimeFilter(data: SeriesData, filter: TimeFilter, unit: TimeUnit): SeriesData {
  if (filter === "all") return data;

  const autocheckedNorm = AUTOCHECKED_EST.replace("T", " ");
  const indices: number[] = [];

  data.series.forEach((d, i) => {
    const norm = d.replace("T", " ");
    if (unit === "day") {
      // For daily: before = 2/25, after = 2/26+
      if (filter === "before" && norm.slice(0, 10) < "2026-02-26") indices.push(i);
      if (filter === "after" && norm.slice(0, 10) >= "2026-02-26") indices.push(i);
    } else {
      if (filter === "before" && norm < autocheckedNorm) indices.push(i);
      if (filter === "after" && norm >= autocheckedNorm) indices.push(i);
    }
  });

  const series = indices.map((i) => data.series[i]);
  const values = indices.map((i) => data.values[i]);
  return { series, values, total: values.reduce((a, b) => a + b, 0) };
}

// ─── Nice integer Y-axis ticks (no duplicates) ───────────────────────
function niceIntTicks(maxVal: number): number[] {
  if (maxVal === 0) return [0];
  const maxTicks = 5;
  if (maxVal < maxTicks) {
    // Show every integer from 0 to maxVal
    return Array.from({ length: maxVal + 1 }, (_, i) => i);
  }
  const step = Math.ceil(maxVal / (maxTicks - 1));
  const ticks: number[] = [];
  for (let v = 0; v <= maxVal; v += step) ticks.push(v);
  return ticks;
}

// ─── Trim trailing zero-buckets (future hours with no data yet) ──────
function trimTrailingZeros(data: SeriesData): SeriesData {
  let end = data.values.length;
  while (end > 1 && data.values[end - 1] === 0) end--;
  return {
    series: data.series.slice(0, end),
    values: data.values.slice(0, end),
    total: data.total, // sum is unchanged — zeros contribute nothing
  };
}

// ─── Format "as of" label for last data point ────────────────────────
function formatAsOf(s: string, unit: TimeUnit): string {
  if (unit === "day") {
    const match = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return s;
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${months[parseInt(match[2], 10) - 1]} ${parseInt(match[3], 10)}`;
  }
  const match = s.match(/(\d{4})-(\d{2})-(\d{2})[\sT](\d{2})/);
  if (!match) return s;
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const mon = months[parseInt(match[2], 10) - 1];
  const day = parseInt(match[3], 10);
  const h = parseInt(match[4], 10);
  const ampm = h >= 12 ? "pm" : "am";
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${mon} ${day}, ${h12}${ampm} EST`;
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
  icon,
  label,
  value,
  sub,
  color,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  sub: string;
  color: "blue" | "slate" | "gray";
  highlight?: boolean;
}) {
  const colorClasses = {
    blue: highlight
      ? "border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10"
      : "border-blue-200",
    slate: "",
    gray: "",
  };

  return (
    <div className={`rounded-xl border p-5 ${colorClasses[color]}`}>
      <div className="flex items-center gap-2 mb-3">
        <span className={highlight ? "text-primary" : "text-muted-foreground"}>{icon}</span>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
      </div>
      <p className={`text-3xl font-bold tabular-nums ${highlight ? "text-primary" : ""}`}>
        {value.toLocaleString()}
      </p>
      <p className="text-xs text-muted-foreground mt-1">{sub}</p>
    </div>
  );
}

// ─── Donut Chart ───────────────────────────────────────────────────
function DonutChart({
  widgetTotal,
  noWidgetTotal,
  widgetPct,
  noWidgetPct,
}: {
  widgetTotal: number;
  noWidgetTotal: number;
  widgetPct: number;
  noWidgetPct: number;
}) {
  const size = 140;
  const cx = size / 2;
  const cy = size / 2;
  const r = 50;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * r;

  const total = widgetTotal + noWidgetTotal;
  const widgetFrac = total > 0 ? widgetTotal / total : 0;
  const widgetArc = circumference * widgetFrac;
  const noWidgetArc = circumference - widgetArc;

  return (
    <div className="rounded-xl border p-4 flex flex-col items-center justify-center min-w-[160px]">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* No Widget arc (gray) */}
        <circle
          cx={cx} cy={cy} r={r}
          fill="none" stroke="#e2e8f0" strokeWidth={strokeWidth}
          strokeDasharray={`${noWidgetArc} ${circumference}`}
          strokeDashoffset={-widgetArc}
          transform={`rotate(-90 ${cx} ${cy})`}
          strokeLinecap="round"
        />
        {/* Widget arc (blue) */}
        <circle
          cx={cx} cy={cy} r={r}
          fill="none" stroke="#2563eb" strokeWidth={strokeWidth}
          strokeDasharray={`${widgetArc} ${circumference}`}
          transform={`rotate(-90 ${cx} ${cy})`}
          strokeLinecap="round"
        />
        {/* Center text */}
        <text x={cx} y={cy - 4} textAnchor="middle" className="fill-foreground" fontSize={18} fontWeight={700}>
          {widgetPct.toFixed(0)}%
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" className="fill-muted-foreground" fontSize={9}>
          auto-opened
        </text>
      </svg>
      <div className="flex gap-3 mt-1 text-[10px]">
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-[#2563eb]" /> Widget ({widgetPct.toFixed(1)}%)
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-[#e2e8f0]" /> None ({noWidgetPct.toFixed(1)}%)
        </span>
      </div>
    </div>
  );
}

// ─── Overlay Chart ──────────────────────────────────────────────────
function OverlayChart({
  withWidget,
  withoutWidget,
  unit,
  onRefresh,
  timeFilter,
  onTimeFilterChange,
}: {
  withWidget: SeriesData;
  withoutWidget: SeriesData;
  unit: TimeUnit;
  onRefresh: () => void;
  timeFilter: TimeFilter;
  onTimeFilterChange: (f: TimeFilter) => void;
}) {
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

  const MIN_PX_PER_POINT = 12; // minimum pixels between data points
  const BASE_W = 660;
  const H = 240;
  const PAD_L = 44;
  const PAD_R = 16;
  const PAD_T = 20;
  const PAD_B = 40;
  const total = allDates.length;
  const W = Math.max(BASE_W, PAD_L + PAD_R + total * MIN_PX_PER_POINT);
  const chartW = W - PAD_L - PAD_R;
  const chartH = H - PAD_T - PAD_B;
  const maxVal = Math.max(1, ...widgetValues, ...noWidgetValues);

  // Autochecked marker at 10am EST Feb 26 — only show when viewing "all"
  const autocheckedIdx = useMemo(() => {
    if (timeFilter !== "all") return -1;
    if (unit === "hour") return allDates.findIndex((s) => s.replace("T", " ") >= AUTOCHECKED_EST);
    return allDates.findIndex((s) => s >= "2026-02-26");
  }, [allDates, unit, timeFilter]);

  const autocheckedX = autocheckedIdx >= 0 && total > 1
    ? PAD_L + (autocheckedIdx / (total - 1)) * chartW
    : null;

  const formatLabel = (s: string) => {
    if (unit === "hour") {
      const match = s.match(/(\d{4})-(\d{2})-(\d{2})[\sT](\d{2})/);
      if (!match) return s.slice(5);
      const month = parseInt(match[2], 10);
      const day = parseInt(match[3], 10);
      const h = parseInt(match[4], 10);
      const ampm = h >= 12 ? "p" : "a";
      const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
      return `${month}/${day} ${h12}${ampm}`;
    }
    return s.slice(5);
  };

  const makePath = (vals: number[]) =>
    vals.map((v, i) => {
      const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
      const y = PAD_T + chartH * (1 - v / maxVal);
      return `${x},${y}`;
    }).join(" ");

  const makeAreaPath = (vals: number[]) => {
    if (vals.length === 0) return "";
    const linePoints = vals.map((v, i) => {
      const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
      const y = PAD_T + chartH * (1 - v / maxVal);
      return `${x},${y}`;
    });
    const firstX = PAD_L + (total === 1 ? chartW / 2 : 0);
    const lastX = PAD_L + (total === 1 ? chartW / 2 : chartW);
    const bottom = PAD_T + chartH;
    return `M${firstX},${bottom} L${linePoints.join(" L")} L${lastX},${bottom} Z`;
  };

  const lines = [
    { label: "Widget Auto-Opened", color: "#2563eb", fillOpacity: 0.08, values: widgetValues, total: withWidget.total },
    { label: "No Widget", color: "#94a3b8", fillOpacity: 0.05, values: noWidgetValues, total: withoutWidget.total },
  ];

  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="text-sm font-bold">Widget vs No Widget</h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            {unit === "hour" ? "Hourly" : "Daily"} traffic since launch
            {allDates.length > 0 && (
              <span className="ml-2 text-[10px] bg-muted rounded px-1.5 py-0.5">
                as of {formatAsOf(allDates[allDates.length - 1], unit)}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ToggleGroup
            options={[["all", "All"], ["before", "Before Autochecked"], ["after", "After Autochecked"]] as const}
            value={timeFilter}
            onChange={onTimeFilterChange}
          />
          <button onClick={onRefresh} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
            ↻ Refresh
          </button>
        </div>
      </div>

      {(() => { const needsScroll = W > BASE_W; return (
      <div className="flex gap-5">
        <div className="flex-1 min-w-0 overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} className={needsScroll ? "" : "w-full"} width={needsScroll ? W : undefined}>
            {/* Y grid */}
            {niceIntTicks(maxVal).map((val) => {
              const y = PAD_T + chartH * (1 - val / maxVal);
              return (
                <g key={val}>
                  <line x1={PAD_L} x2={W - PAD_R} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.06} />
                  <text x={PAD_L - 8} y={y + 3} textAnchor="end" className="fill-muted-foreground" fontSize={9}>{val}</text>
                </g>
              );
            })}

            {/* Autochecked marker */}
            {autocheckedX !== null && (
              <g>
                <line
                  x1={autocheckedX} x2={autocheckedX}
                  y1={PAD_T} y2={PAD_T + chartH}
                  stroke="#8b5cf6" strokeWidth={1.5} strokeDasharray="5 3"
                />
                <rect x={autocheckedX - 1} y={PAD_T - 2} width={68} height={14} rx={3} fill="#8b5cf6" fillOpacity={0.12} />
                <text x={autocheckedX + 4} y={PAD_T + 8} fontSize={8} fill="#8b5cf6" fontWeight={600}>
                  Autochecked
                </text>
              </g>
            )}

            {/* X labels */}
            {allDates.map((d, i) => {
              const labelCount = unit === "hour" ? 10 : 7;
              const step = Math.max(1, Math.floor(total / labelCount));
              if (i % step !== 0 && i !== total - 1) return null;
              const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
              return (
                <text key={d} x={x} y={H - 8} textAnchor="middle" className="fill-muted-foreground" fontSize={8}>
                  {formatLabel(d)}
                </text>
              );
            })}

            {/* Area fills */}
            {lines.map((line) => (
              <path
                key={`area-${line.label}`}
                d={makeAreaPath(line.values)}
                fill={line.color}
                fillOpacity={line.fillOpacity}
              />
            ))}

            {/* Lines */}
            {lines.map((line) => (
              <g key={line.label}>
                <polyline
                  points={makePath(line.values)}
                  fill="none"
                  stroke={line.color}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {total <= 80 && line.values.map((v, i) => {
                  const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
                  const y = PAD_T + chartH * (1 - v / maxVal);
                  return (
                    <g key={i}>
                      <circle
                        cx={x} cy={y}
                        r={total > 40 ? 2 : 3}
                        fill="white" stroke={line.color} strokeWidth={1.5}
                      />
                      <circle
                        cx={x} cy={y} r={8}
                        fill="transparent" className="cursor-pointer"
                      >
                        <title>{`${formatLabel(allDates[i])}: ${v} ${line.label}`}</title>
                      </circle>
                    </g>
                  );
                })}
              </g>
            ))}
          </svg>
        </div>

        {/* Legend */}
        <div className="shrink-0 w-44 space-y-5 pt-3">
          {lines.map((line) => (
            <div key={line.label}>
              <div className="flex items-center gap-2 mb-1">
                <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: line.color }} />
                <p className="text-xs font-semibold">{line.label}</p>
              </div>
              <p className="text-2xl font-bold tabular-nums ml-[18px]">{line.total.toLocaleString()}</p>
              <p className="text-[11px] text-muted-foreground ml-[18px]">
                {allDates.length > 0 ? (line.total / allDates.length).toFixed(1) : "0"} avg/{unit === "hour" ? "hr" : "day"}
              </p>
            </div>
          ))}
        </div>
      </div>
      ); })()}
    </div>
  );
}

// ─── Single Metric Chart (reusable for ad clicks, etc.) ────────────
interface QueryResponse {
  series: string[];
  values: Record<string, number>;
}

function SingleMetricChart({
  title,
  description,
  icon,
  color,
  where,
  event,
  unit,
  countType,
  startEst = START_EST,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  where: string;
  event: string;
  unit: TimeUnit;
  countType: CountType;
  startEst?: string;
}) {
  const [rawData, setRawData] = useState<SeriesData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  const fetchData = useCallback((forceRefresh = false) => {
    setLoading(true);
    setError(null);
    const to = "2026-12-31";

    const fromDate = startEst.slice(0, 10); // derive from date from startEst
    const params = new URLSearchParams({
      from: fromDate,
      to,
      event,
      where,
      unit: "hour",
      type: countType,
    });
    if (forceRefresh) params.set("refresh", "1");

    fetch(`/api/mixpanel/query?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error(`API error ${res.status}`);
        return res.json() as Promise<QueryResponse>;
      })
      .then((json) => {
        const rawSeries = json.series || [];
        const startNorm = startEst.replace("T", " ");
        const todayStr = new Date().toISOString().slice(0, 10);
        const series = rawSeries.filter((d) => {
          const norm = d.replace("T", " ");
          return norm >= startNorm && norm.slice(0, 10) <= todayStr;
        });
        const values = series.map((d) => json.values[d] ?? 0);
        const raw: SeriesData = { series, values, total: values.reduce((a, b) => a + b, 0) };
        setRawData(trimTrailingZeros(raw));
        setHasLoaded(true);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [event, where, countType, startEst]);

  // Auto-load on mount
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-fetch when countType changes
  useEffect(() => {
    if (hasLoaded) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countType]);

  const data = useMemo(() => {
    if (!rawData) return null;
    return unit === "day" ? aggregateToDaily(rawData) : rawData;
  }, [rawData, unit]);

  const formatLabel = (s: string) => {
    if (unit === "hour") {
      const match = s.match(/(\d{4})-(\d{2})-(\d{2})[\sT](\d{2})/);
      if (!match) return s.slice(5);
      const month = parseInt(match[2], 10);
      const day = parseInt(match[3], 10);
      const h = parseInt(match[4], 10);
      const ampm = h >= 12 ? "p" : "a";
      const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
      return `${month}/${day} ${h12}${ampm}`;
    }
    return s.slice(5);
  };

  const MIN_PX_PER_POINT = 12;
  const BASE_W = 660;
  const H = 200;
  const PAD_L = 44;
  const PAD_R = 16;
  const PAD_T = 20;
  const PAD_B = 40;
  const chartH = H - PAD_T - PAD_B;

  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {icon}
          <div>
            <h4 className="text-sm font-bold">{title}</h4>
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchData(true)}
            disabled={loading}
            className="text-[10px] text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30"
          >
            {loading ? <Loader2 className="size-3 animate-spin inline" /> : "↻ Refresh"}
          </button>
        </div>
      </div>

      {loading && !data && (
        <div className="rounded-lg border-2 border-dashed p-8 text-center">
          <Loader2 className="size-5 animate-spin text-primary mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Fetching data…</p>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={() => fetchData()} className="mt-2">Retry</Button>
        </div>
      )}

      {!data && !loading && !error && (
        <div className="rounded-lg border-2 border-dashed p-8 text-center">
          <Loader2 className="size-5 animate-spin text-primary mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Loading…</p>
        </div>
      )}

      {data && !error && (() => {
        const total = data.series.length;
        const maxVal = Math.max(1, ...data.values);
        const W = Math.max(BASE_W, PAD_L + PAD_R + total * MIN_PX_PER_POINT);
        const chartW = W - PAD_L - PAD_R;

        const makePath = (vals: number[]) =>
          vals.map((v, i) => {
            const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
            const y = PAD_T + chartH * (1 - v / maxVal);
            return `${x},${y}`;
          }).join(" ");

        const makeAreaPath = (vals: number[]) => {
          if (vals.length === 0) return "";
          const linePoints = vals.map((v, i) => {
            const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
            const y = PAD_T + chartH * (1 - v / maxVal);
            return `${x},${y}`;
          });
          const firstX = PAD_L + (total === 1 ? chartW / 2 : 0);
          const lastX = PAD_L + (total === 1 ? chartW / 2 : chartW);
          const bottom = PAD_T + chartH;
          return `M${firstX},${bottom} L${linePoints.join(" L")} L${lastX},${bottom} Z`;
        };

        const needsScroll = W > BASE_W;

        return (
          <div className="flex gap-5">
            <div className="flex-1 min-w-0 overflow-x-auto">
              <svg viewBox={`0 0 ${W} ${H}`} className={needsScroll ? "" : "w-full"} width={needsScroll ? W : undefined}>
                {niceIntTicks(maxVal).map((val) => {
                  const y = PAD_T + chartH * (1 - val / maxVal);
                  return (
                    <g key={val}>
                      <line x1={PAD_L} x2={W - PAD_R} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.06} />
                      <text x={PAD_L - 8} y={y + 3} textAnchor="end" className="fill-muted-foreground" fontSize={9}>{val}</text>
                    </g>
                  );
                })}

                {data.series.map((d, i) => {
                  const labelCount = unit === "hour" ? 10 : 7;
                  const step = Math.max(1, Math.floor(total / labelCount));
                  if (i % step !== 0 && i !== total - 1) return null;
                  const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
                  return (
                    <text key={d} x={x} y={H - 8} textAnchor="middle" className="fill-muted-foreground" fontSize={8}>
                      {formatLabel(d)}
                    </text>
                  );
                })}

                <path d={makeAreaPath(data.values)} fill={color} fillOpacity={0.08} />
                <polyline
                  points={makePath(data.values)}
                  fill="none" stroke={color} strokeWidth={2.5}
                  strokeLinejoin="round" strokeLinecap="round"
                />
                {total <= 80 && data.values.map((v, i) => {
                  const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
                  const y = PAD_T + chartH * (1 - v / maxVal);
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r={total > 40 ? 2 : 3} fill="white" stroke={color} strokeWidth={1.5} />
                      <circle cx={x} cy={y} r={8} fill="transparent" className="cursor-pointer">
                        <title>{`${formatLabel(data.series[i])}: ${v}`}</title>
                      </circle>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="shrink-0 w-44 pt-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <p className="text-xs font-semibold">{title}</p>
              </div>
              <p className="text-2xl font-bold tabular-nums ml-[18px]">{data.total.toLocaleString()}</p>
              <p className="text-[11px] text-muted-foreground ml-[18px]">
                {total > 0 ? (data.total / total).toFixed(1) : "0"} avg/{unit === "hour" ? "hr" : "day"}
              </p>
              {data.series.length > 0 && (
                <p className="text-[10px] text-muted-foreground/60 ml-[18px] mt-2">
                  as of {formatAsOf(data.series[data.series.length - 1], unit)}
                </p>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
