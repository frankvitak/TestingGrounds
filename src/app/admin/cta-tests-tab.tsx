"use client";

import { useState, useMemo, useCallback } from "react";
import { Plus, Trash2, BarChart3, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCTATests,
  type CTAVariant,
} from "@/lib/stores/cta-tests";

// ─── Colors for chart lines ──────────────────────────────────────────
const CHART_COLORS = [
  "#2563eb", "#dc2626", "#16a34a", "#d97706", "#7c3aed",
  "#ec4899", "#0891b2", "#84cc16", "#f97316", "#6366f1",
];

export function CTATestsTab() {
  return (
    <div className="space-y-10">
      <VariantSection
        title="Listing Page CTA"
        description="The CTA shown on vehicle cards in search results (non-PRO users)"
        type="listing"
      />
      <VariantSection
        title="VDP — Verified OTD Cell"
        description="The CTA button in the pricing row on the vehicle detail page"
        type="vdpOtdCell"
      />
      <VariantSection
        title="VDP — Market Insights"
        description="The CTA shown in the Market Insights section on the vehicle detail page (non-PRO users)"
        type="vdp"
      />
      <ClickChart />
    </div>
  );
}

// ─── Variant management section ──────────────────────────────────────
function VariantSection({
  title,
  description,
  type,
}: {
  title: string;
  description: string;
  type: "listing" | "vdp" | "vdpOtdCell";
}) {
  const store = useCTATests();
  const [newLabel, setNewLabel] = useState("");

  const storeMap = {
    listing: {
      variants: store.listingVariants,
      activeId: store.activeListingId,
      setActive: store.setActiveListingId,
      add: store.addListingVariant,
      remove: store.removeListingVariant,
    },
    vdp: {
      variants: store.vdpVariants,
      activeId: store.activeVdpId,
      setActive: store.setActiveVdpId,
      add: store.addVdpVariant,
      remove: store.removeVdpVariant,
    },
    vdpOtdCell: {
      variants: store.vdpOtdCellVariants,
      activeId: store.activeVdpOtdCellId,
      setActive: store.setActiveVdpOtdCellId,
      add: store.addVdpOtdCellVariant,
      remove: store.removeVdpOtdCellVariant,
    },
  }[type];

  const variants = storeMap.variants;
  const activeId = storeMap.activeId;
  const setActive = storeMap.setActive;
  const addVariant = storeMap.add;
  const removeVariant = storeMap.remove;

  const handleAdd = () => {
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    addVariant(trimmed);
    setNewLabel("");
  };

  return (
    <section>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="text-xs text-muted-foreground mb-3">{description}</p>

      <div className="space-y-2">
        {variants.map((v) => (
          <div
            key={v.id}
            className={`flex items-center gap-3 rounded-lg border p-3 transition-colors ${
              v.id === activeId ? "border-primary bg-primary/5" : ""
            }`}
          >
            {/* Radio for active selection */}
            <button
              onClick={() => setActive(v.id)}
              className={`shrink-0 size-4 rounded-full border-2 transition-colors ${
                v.id === activeId
                  ? "border-primary bg-primary"
                  : "border-muted-foreground/40"
              }`}
              aria-label={`Set "${v.label}" as active`}
            >
              {v.id === activeId && (
                <span className="block size-1.5 mx-auto rounded-full bg-white" />
              )}
            </button>

            <span className="flex-1 text-sm font-medium">{v.label}</span>

            {v.id === activeId && (
              <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                Active
              </span>
            )}

            <button
              onClick={() => removeVariant(v.id)}
              disabled={v.id === activeId || variants.length <= 1}
              className="text-muted-foreground hover:text-destructive disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              aria-label={`Remove "${v.label}"`}
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Add new variant */}
      <div className="flex gap-2 mt-3">
        <Input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="New CTA text..."
          className="text-sm"
        />
        <Button size="sm" onClick={handleAdd} disabled={!newLabel.trim()}>
          <Plus className="size-4 mr-1" />
          Add
        </Button>
      </div>
    </section>
  );
}

// ─── Preset range helpers ────────────────────────────────────────────
type RangePreset = "7d" | "14d" | "30d" | "90d" | "custom";
type LocationFilter = "all" | "listing" | "vdp";

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

// ─── Mixpanel response types ─────────────────────────────────────────
interface MixpanelSegmentationData {
  data: {
    series: string[];
    values: Record<string, Record<string, number>>;
  };
}

// ─── Click comparison chart (Mixpanel-powered) ──────────────────────
function ClickChart() {
  const [rangePreset, setRangePreset] = useState<RangePreset>("30d");
  const [customFrom, setCustomFrom] = useState(daysAgo(30));
  const [customTo, setCustomTo] = useState(todayStr());
  const [location, setLocation] = useState<LocationFilter>("all");
  const [data, setData] = useState<MixpanelSegmentationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Resolve date range
  const dateRange = useMemo(() => {
    if (rangePreset === "custom") return { from: customFrom, to: customTo };
    const days = { "7d": 7, "14d": 14, "30d": 30, "90d": 90 }[rangePreset];
    return { from: daysAgo(days), to: todayStr() };
  }, [rangePreset, customFrom, customTo]);

  // Fetch from Mixpanel API route (manual trigger)
  const fetchData = useCallback(() => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      from: dateRange.from,
      to: dateRange.to,
      on: "Name",
    });

    if (location !== "all") {
      const locValue = location === "listing" ? "Listing" : "VDP";
      params.set("where", `properties["Location"] == "${locValue}"`);
    }

    fetch(`/api/mixpanel/cta-clicks?${params}`)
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
  }, [dateRange.from, dateRange.to, location]);

  // Transform Mixpanel data into chart series
  const chartData = useMemo(() => {
    if (!data?.data) return { dates: [] as string[], series: [] as { id: string; label: string; color: string; values: number[] }[] };

    const dates = [...data.data.series].sort();
    const entries = Object.entries(data.data.values);

    const series = entries.map(([name, dateValues], i) => ({
      id: name,
      label: name,
      color: CHART_COLORS[i % CHART_COLORS.length],
      values: dates.map((d) => dateValues[d] ?? 0),
    }));

    return { dates, series };
  }, [data]);

  // Compute daily averages per CTA
  const dailyAverages = useMemo(() => {
    const avgs: Record<string, number> = {};
    for (const s of chartData.series) {
      if (s.values.length === 0) {
        avgs[s.id] = 0;
      } else {
        avgs[s.id] = s.values.reduce((a, b) => a + b, 0) / s.values.length;
      }
    }
    return avgs;
  }, [chartData]);

  // Chart dimensions
  const W = 600;
  const H = 200;
  const PAD_L = 40;
  const PAD_R = 16;
  const PAD_T = 16;
  const PAD_B = 40;
  const chartW = W - PAD_L - PAD_R;
  const chartH = H - PAD_T - PAD_B;

  const maxVal = Math.max(1, ...chartData.series.flatMap((s) => s.values));

  const RANGE_OPTIONS: { value: RangePreset; label: string }[] = [
    { value: "7d", label: "7 days" },
    { value: "14d", label: "14 days" },
    { value: "30d", label: "30 days" },
    { value: "90d", label: "90 days" },
    { value: "custom", label: "Custom" },
  ];

  const LOCATION_OPTIONS: { value: LocationFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "listing", label: "Listing" },
    { value: "vdp", label: "VDP" },
  ];

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <BarChart3 className="size-5 text-primary" />
        <h3 className="text-base font-semibold">Click Comparison</h3>
      </div>
      <p className="text-xs text-muted-foreground mb-3">
        Daily CTA click counts from Mixpanel, segmented by CTA name.
      </p>

      {/* Date range selector */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="text-xs font-medium text-muted-foreground">Range:</span>
        <div className="flex gap-1 rounded-lg bg-muted p-0.5">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setRangePreset(opt.value)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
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
            <span className="text-xs text-muted-foreground">to</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-md border bg-background px-2 py-1 text-xs"
            />
          </div>
        )}
      </div>

      {/* Location filter */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="text-xs font-medium text-muted-foreground">Location:</span>
        <div className="flex gap-1 rounded-lg bg-muted p-0.5">
          {LOCATION_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setLocation(opt.value)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                location === opt.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Load button */}
      <div className="mb-4">
        <Button size="sm" onClick={fetchData} disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="size-4 mr-1 animate-spin" />
              Loading...
            </>
          ) : data ? (
            "Refresh Data"
          ) : (
            "Load Data"
          )}
        </Button>
      </div>

      {/* Loading / Error / Chart */}
      {loading ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
          <Loader2 className="size-4 animate-spin" />
          Loading Mixpanel data...
        </div>
      ) : error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center text-sm text-destructive">
          Failed to load chart data: {error}
        </div>
      ) : chartData.dates.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No click data found for this date range
        </div>
      ) : (
        <div className="rounded-lg border p-4 overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[600px]">
            {/* Y-axis grid */}
            {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
              const y = PAD_T + chartH * (1 - pct);
              const val = Math.round(maxVal * pct);
              return (
                <g key={pct}>
                  <line
                    x1={PAD_L}
                    x2={W - PAD_R}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.1}
                  />
                  <text
                    x={PAD_L - 6}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-muted-foreground"
                    fontSize={10}
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* X-axis date labels */}
            {chartData.dates.map((d, i) => {
              const x = PAD_L + (chartData.dates.length === 1 ? chartW / 2 : (i / (chartData.dates.length - 1)) * chartW);
              return (
                <text
                  key={d}
                  x={x}
                  y={H - 8}
                  textAnchor="middle"
                  className="fill-muted-foreground"
                  fontSize={9}
                >
                  {d.slice(5)}
                </text>
              );
            })}

            {/* Lines */}
            {chartData.series.map((s) => {
              const points = s.values.map((v, i) => {
                const x = PAD_L + (chartData.dates.length === 1 ? chartW / 2 : (i / (chartData.dates.length - 1)) * chartW);
                const y = PAD_T + chartH * (1 - v / maxVal);
                return `${x},${y}`;
              });
              return (
                <g key={s.id}>
                  <polyline
                    points={points.join(" ")}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                  {s.values.map((v, i) => {
                    const x = PAD_L + (chartData.dates.length === 1 ? chartW / 2 : (i / (chartData.dates.length - 1)) * chartW);
                    const y = PAD_T + chartH * (1 - v / maxVal);
                    return (
                      <circle
                        key={i}
                        cx={x}
                        cy={y}
                        r={3}
                        fill={s.color}
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>

          {/* Daily averages legend */}
          <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t text-xs">
            {chartData.series.map((s) => (
              <div key={s.id} className="flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span className="font-medium">{s.label}</span>
                <span className="text-muted-foreground">
                  avg {dailyAverages[s.id]?.toFixed(1)}/day
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
