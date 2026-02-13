"use client";

import { useState, useMemo } from "react";
import { Plus, Trash2, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCTATests,
  type CTAVariant,
  type CTAClick,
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
        title="VDP CTA"
        description="The CTA shown on the vehicle detail page (non-PRO users)"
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
  type: "listing" | "vdp";
}) {
  const store = useCTATests();
  const [newLabel, setNewLabel] = useState("");

  const variants = type === "listing" ? store.listingVariants : store.vdpVariants;
  const activeId = type === "listing" ? store.activeListingId : store.activeVdpId;
  const setActive = type === "listing" ? store.setActiveListingId : store.setActiveVdpId;
  const addVariant = type === "listing" ? store.addListingVariant : store.addVdpVariant;
  const removeVariant = type === "listing" ? store.removeListingVariant : store.removeVdpVariant;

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

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

// ─── Click comparison chart ──────────────────────────────────────────
function ClickChart() {
  const { clicks, listingVariants, vdpVariants } = useCTATests();
  const allVariants = useMemo(
    () => [...listingVariants, ...vdpVariants],
    [listingVariants, vdpVariants]
  );

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [rangePreset, setRangePreset] = useState<RangePreset>("30d");
  const [customFrom, setCustomFrom] = useState(daysAgo(30));
  const [customTo, setCustomTo] = useState(todayStr());

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Resolve date range
  const dateRange = useMemo(() => {
    if (rangePreset === "custom") return { from: customFrom, to: customTo };
    const days = { "7d": 7, "14d": 14, "30d": 30, "90d": 90 }[rangePreset];
    return { from: daysAgo(days), to: todayStr() };
  }, [rangePreset, customFrom, customTo]);

  // Filter clicks by date range, then compute chart data
  const chartData = useMemo(() => {
    if (selectedIds.size === 0) return { dates: [] as string[], series: [] as { id: string; label: string; color: string; values: number[] }[] };

    const { from, to } = dateRange;

    // Group clicks by ctaId -> date -> count (within range)
    const countMap: Record<string, Record<string, number>> = {};
    for (const click of clicks) {
      if (!selectedIds.has(click.ctaId)) continue;
      if (click.date < from || click.date > to) continue;
      if (!countMap[click.ctaId]) countMap[click.ctaId] = {};
      countMap[click.ctaId][click.date] = (countMap[click.ctaId][click.date] || 0) + 1;
    }

    // Collect all dates and sort
    const dateSet = new Set<string>();
    for (const byDate of Object.values(countMap)) {
      for (const d of Object.keys(byDate)) dateSet.add(d);
    }
    const dates = Array.from(dateSet).sort();

    // Build series
    const variantIndex = allVariants.reduce<Record<string, number>>((acc, v, i) => {
      acc[v.id] = i;
      return acc;
    }, {});

    const series = Array.from(selectedIds).map((id) => {
      const variant = allVariants.find((v) => v.id === id);
      const color = CHART_COLORS[(variantIndex[id] ?? 0) % CHART_COLORS.length];
      const values = dates.map((d) => countMap[id]?.[d] ?? 0);
      return { id, label: variant?.label ?? id, color, values };
    });

    return { dates, series };
  }, [clicks, selectedIds, allVariants, dateRange]);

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

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <BarChart3 className="size-5 text-primary" />
        <h3 className="text-base font-semibold">Click Comparison</h3>
      </div>
      <p className="text-xs text-muted-foreground mb-3">
        Select CTAs to compare daily click counts. Only non-PRO user clicks are tracked (1 per session).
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

      {/* CTA selector chips */}
      <div className="flex flex-wrap gap-2 mb-4">
        {allVariants.map((v, i) => {
          const color = CHART_COLORS[i % CHART_COLORS.length];
          const isSelected = selectedIds.has(v.id);
          return (
            <button
              key={v.id}
              onClick={() => toggleSelected(v.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                isSelected
                  ? "border-current text-foreground"
                  : "border-muted text-muted-foreground"
              }`}
              style={isSelected ? { borderColor: color, color } : undefined}
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: isSelected ? color : "currentColor", opacity: isSelected ? 1 : 0.3 }}
              />
              {v.label}
              {v.id.startsWith("listing") ? " (Listing)" : " (VDP)"}
            </button>
          );
        })}
      </div>

      {/* Chart */}
      {chartData.dates.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {selectedIds.size === 0
            ? "Select one or more CTAs above to view the chart"
            : "No click data recorded for the selected CTAs in this date range"}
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
