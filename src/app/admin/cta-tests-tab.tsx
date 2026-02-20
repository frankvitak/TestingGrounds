"use client";

import { useState, useMemo, useCallback, useRef } from "react";
import { Plus, Trash2, BarChart3, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import { useCTATests } from "@/lib/stores/cta-tests";
import { useCTAVariants } from "@/lib/hooks/use-cta-variants";

// ─── Colors for chart lines ──────────────────────────────────────────
const CHART_COLORS = [
  "#2563eb", "#dc2626", "#16a34a", "#d97706", "#7c3aed",
  "#ec4899", "#0891b2", "#84cc16", "#f97316", "#6366f1",
];

const SECTIONS = [
  {
    id: "listing",
    title: "Listing Page CTA",
    shortTitle: "Listing",
    description: "The CTA shown on vehicle cards in search results (non-PRO users)",
    type: "listing" as const,
    where: 'properties["Location"] == "listing"',
  },
  {
    id: "vdpOtdCell",
    title: "VDP — Verified OTD Cell",
    shortTitle: "VDP OTD Cell",
    description: "The CTA button in the pricing row on the vehicle detail page",
    type: "vdpOtdCell" as const,
    where: 'properties["Placement"] == "verified_otd"',
  },
  {
    id: "vdp",
    title: "VDP — Market Insights",
    shortTitle: "Market Insights",
    description: "The CTA shown in the Market Insights section on the VDP (non-PRO users)",
    type: "vdp" as const,
    where: 'properties["Placement"] == "market_insights"',
  },
];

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

const RANGE_OPTIONS: { value: RangePreset; label: string }[] = [
  { value: "7d", label: "7d" },
  { value: "14d", label: "14d" },
  { value: "30d", label: "30d" },
  { value: "90d", label: "90d" },
  { value: "custom", label: "Custom" },
];

// ─── Main tab ────────────────────────────────────────────────────────
export function CTATestsTab() {
  const [rangePreset, setRangePreset] = useState<RangePreset>("30d");
  const [customFrom, setCustomFrom] = useState(daysAgo(30));
  const [customTo, setCustomTo] = useState(todayStr());
  const [activeSection, setActiveSection] = useState(SECTIONS[0].id);

  const dateRange = useMemo(() => {
    if (rangePreset === "custom") return { from: customFrom, to: customTo };
    const days = { "7d": 7, "14d": 14, "30d": 30, "90d": 90 }[rangePreset];
    return { from: daysAgo(days), to: todayStr() };
  }, [rangePreset, customFrom, customTo]);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const scrollTo = (id: string) => {
    setActiveSection(id);
    sectionRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex h-full">
      {/* Sticky left nav */}
      <nav className="hidden lg:flex flex-col shrink-0 w-[25%] max-w-[280px] border-r bg-muted/30 p-4 gap-1">
        <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2 px-2">
          Sections
        </span>
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => scrollTo(s.id)}
            className={`text-left text-sm rounded-md px-2 py-1.5 transition-colors ${
              activeSection === s.id
                ? "bg-background text-foreground font-medium shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            }`}
          >
            {s.shortTitle}
          </button>
        ))}
      </nav>

      {/* Main scrollable area */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
        {/* Sticky date range bar */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-6 py-3">
          <div className="flex flex-wrap items-center gap-2">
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
        </div>

        {/* Sections — min-h-screen on last child ensures it can scroll to top */}
        <div className="px-6 py-6 space-y-12 [&>:last-child]:min-h-[calc(100vh-8rem)]">
          {SECTIONS.map((s) => (
            <section
              key={s.id}
              ref={(el) => { sectionRefs.current[s.id] = el; }}
              className="scroll-mt-16"
            >
              {/* Section header */}
              <div className="mb-4">
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="text-xs text-muted-foreground">{s.description}</p>
              </div>

              {/* Chart */}
              <LocationChart where={s.where} dateRange={dateRange} type={s.type} />

              {/* CTA variants */}
              <div className="mt-6">
                <VariantList type={s.type} />
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Variant list (CTA management) ──────────────────────────────────
function VariantList({ type }: { type: "listing" | "vdp" | "vdpOtdCell" }) {
  const store = useCTATests();
  const queryClient = useQueryClient();
  const { isLoading: isHydrating } = useCTAVariants();
  const [newLabel, setNewLabel] = useState("");
  const [saving, setSaving] = useState(false);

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

  const { variants, activeId, setActive, add: addVariant, remove: removeVariant } = storeMap;

  const withSave = async (fn: () => Promise<unknown>) => {
    setSaving(true);
    try {
      await fn();
      queryClient.invalidateQueries({ queryKey: ["cta-variants"] });
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = () => {
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    withSave(() => addVariant(trimmed));
    setNewLabel("");
  };

  return (
    <>
      <div className="flex items-center gap-2 mb-2">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          CTA Variants
        </h4>
        {(saving || isHydrating) && <Loader2 className="size-3 animate-spin text-muted-foreground" />}
      </div>
      <div className="space-y-1.5">
        {variants.map((v) => (
          <div
            key={v.id}
            className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
              v.id === activeId ? "border-primary bg-primary/5" : ""
            }`}
          >
            <button
              onClick={() => withSave(() => setActive(v.id))}
              disabled={saving}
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
              onClick={() => withSave(() => removeVariant(v.id))}
              disabled={saving || v.id === activeId || variants.length <= 1}
              className="text-muted-foreground hover:text-destructive disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              aria-label={`Remove "${v.label}"`}
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mt-2">
        <Input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="New CTA text..."
          className="text-sm h-8"
        />
        <Button size="sm" className="h-8" onClick={handleAdd} disabled={saving || !newLabel.trim()}>
          <Plus className="size-3.5 mr-1" />
          Add
        </Button>
      </div>
    </>
  );
}

// ─── Mixpanel response types ─────────────────────────────────────────
interface MixpanelSegmentationData {
  data: {
    series: string[];
    values: Record<string, Record<string, number>>;
  };
}

// ─── Chart with integrated legend ───────────────────────────────────
function LocationChart({
  where,
  dateRange,
  type,
}: {
  where: string;
  dateRange: { from: string; to: string };
  type: "listing" | "vdp" | "vdpOtdCell";
}) {
  useCTAVariants();
  const store = useCTATests();
  const [data, setData] = useState<MixpanelSegmentationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get variant labels for this section to show on the chart
  const variants = {
    listing: store.listingVariants,
    vdp: store.vdpVariants,
    vdpOtdCell: store.vdpOtdCellVariants,
  }[type];
  const activeId = {
    listing: store.activeListingId,
    vdp: store.activeVdpId,
    vdpOtdCell: store.activeVdpOtdCellId,
  }[type];

  const fetchData = useCallback(() => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      from: dateRange.from,
      to: dateRange.to,
      on: "Name",
      where,
    });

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
  }, [dateRange.from, dateRange.to, where]);

  // Build chart series — one line per variant label that has data
  const chartData = useMemo(() => {
    if (!data?.data) return { dates: [] as string[], series: [] as { id: string; label: string; color: string; values: number[]; isActive: boolean }[] };

    const dates = [...data.data.series].sort();
    const variantLabels = variants.map((v) => v.label);

    // Build series for each variant that has Mixpanel data
    const series = variantLabels
      .map((label, i) => {
        const dateValues = data.data.values[label];
        if (!dateValues) return null;
        const variant = variants[i];
        return {
          id: label,
          label,
          color: CHART_COLORS[i % CHART_COLORS.length],
          values: dates.map((d) => dateValues[d] ?? 0),
          isActive: variant?.id === activeId,
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null);

    // Also include any Mixpanel names that don't match current variants (historical)
    const knownLabels = new Set(variantLabels);
    const extraEntries = Object.entries(data.data.values)
      .filter(([name]) => !knownLabels.has(name));
    for (const [name, dateValues] of extraEntries) {
      const idx = series.length;
      series.push({
        id: name,
        label: name,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        values: dates.map((d) => dateValues[d] ?? 0),
        isActive: false,
      });
    }

    return { dates, series };
  }, [data, variants, activeId]);

  const dailyAverages = useMemo(() => {
    const avgs: Record<string, number> = {};
    for (const s of chartData.series) {
      avgs[s.id] = s.values.length === 0 ? 0 : s.values.reduce((a, b) => a + b, 0) / s.values.length;
    }
    return avgs;
  }, [chartData]);

  const totalClicks = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const s of chartData.series) {
      totals[s.id] = s.values.reduce((a, b) => a + b, 0);
    }
    return totals;
  }, [chartData]);

  const W = 520;
  const H = 180;
  const PAD_L = 36;
  const PAD_R = 12;
  const PAD_T = 12;
  const PAD_B = 32;
  const chartW = W - PAD_L - PAD_R;
  const chartH = H - PAD_T - PAD_B;
  const maxVal = Math.max(1, ...chartData.series.flatMap((s) => s.values));

  // Not loaded yet
  if (!data && !loading && !error) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center">
        <Button size="sm" variant="outline" onClick={fetchData}>
          <BarChart3 className="size-4 mr-1.5" />
          Load Chart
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

  if (chartData.dates.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        No click data for this date range
        <div className="mt-2">
          <Button size="sm" variant="outline" onClick={fetchData}>Refresh</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border p-4">
      {/* Chart + legend side by side */}
      <div className="flex gap-4">
        {/* SVG chart */}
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

            {/* X labels — show ~7 evenly spaced */}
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
                <g key={s.id}>
                  <polyline points={points.join(" ")} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeOpacity={s.isActive ? 1 : 0.6} />
                  {s.values.map((v, i) => {
                    const x = PAD_L + (total === 1 ? chartW / 2 : (i / (total - 1)) * chartW);
                    const y = PAD_T + chartH * (1 - v / maxVal);
                    return <circle key={i} cx={x} cy={y} r={2.5} fill={s.color} fillOpacity={s.isActive ? 1 : 0.6} />;
                  })}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right legend */}
        <div className="shrink-0 w-44 space-y-2 pt-1">
          {chartData.series.map((s) => (
            <div key={s.id} className="flex items-start gap-2">
              <span className="size-2.5 rounded-full mt-1 shrink-0" style={{ backgroundColor: s.color }} />
              <div className="min-w-0">
                <p className={`text-xs leading-tight truncate ${s.isActive ? "font-semibold" : "font-medium"}`}>
                  {s.label}
                  {s.isActive && <span className="text-primary ml-1">●</span>}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {totalClicks[s.id]} total · {dailyAverages[s.id]?.toFixed(1)}/day
                </p>
              </div>
            </div>
          ))}
          <button
            onClick={fetchData}
            className="text-[10px] text-muted-foreground hover:text-foreground transition-colors pt-1"
          >
            ↻ Refresh
          </button>
        </div>
      </div>
    </div>
  );
}
