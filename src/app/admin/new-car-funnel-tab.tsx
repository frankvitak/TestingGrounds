"use client";

import { useState } from "react";
import { RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StepResult {
  name: string;
  counts: Record<string, number>;
}

interface FunnelData {
  steps: StepResult[];
  from: string;
  to: string;
}

const MOBILE_OS = new Set(["iOS", "Android", "Windows Phone", "BlackBerry"]);

function bucketCounts(counts: Record<string, number>) {
  let mobile = 0;
  let desktop = 0;
  for (const [os, count] of Object.entries(counts)) {
    if (MOBILE_OS.has(os)) {
      mobile += count;
    } else {
      desktop += count;
    }
  }
  return { mobile, desktop };
}

function pct(num: number, den: number): string {
  if (den === 0) return "0%";
  return (num / den * 100).toFixed(1) + "%";
}

export function NewCarFunnelTab() {
  const [data, setData] = useState<FunnelData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadData(refresh = false) {
    setLoading(true);
    setError(null);
    try {
      const url = "/api/mixpanel/funnel" + (refresh ? "?refresh=1" : "");
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  const bucketed = data?.steps.map((s) => ({
    name: s.name,
    ...bucketCounts(s.counts),
  }));

  const step1Mobile = bucketed?.[0]?.mobile ?? 0;
  const step1Desktop = bucketed?.[0]?.desktop ?? 0;
  const lastMobile = bucketed?.[bucketed.length - 1]?.mobile ?? 0;
  const lastDesktop = bucketed?.[bucketed.length - 1]?.desktop ?? 0;
  const mobileConv = step1Mobile > 0 ? lastMobile / step1Mobile : 0;
  const desktopConv = step1Desktop > 0 ? lastDesktop / step1Desktop : 0;
  const delta = mobileConv - desktopConv;

  return (
    <div className="mx-auto max-w-4xl px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">New Car Funnel — Mobile vs Desktop</h2>
          {data && (
            <p className="text-sm text-muted-foreground">
              {data.from} to {data.to} (rolling 7 days)
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => loadData(false)} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Load Data
          </Button>
          <Button variant="outline" size="sm" onClick={() => loadData(true)} disabled={loading}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Force Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {bucketed && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-lg border p-5">
              <p className="text-sm font-medium text-muted-foreground">Mobile Conversion</p>
              <p className="mt-1 text-3xl font-bold text-blue-600">{pct(lastMobile, step1Mobile)}</p>
            </div>
            <div className="rounded-lg border p-5">
              <p className="text-sm font-medium text-muted-foreground">Desktop Conversion</p>
              <p className="mt-1 text-3xl font-bold text-green-600">{pct(lastDesktop, step1Desktop)}</p>
            </div>
            <div className="rounded-lg border p-5">
              <p className="text-sm font-medium text-muted-foreground">Delta (Mobile - Desktop)</p>
              <p className={`mt-1 text-3xl font-bold ${delta >= 0 ? "text-green-600" : "text-red-600"}`}>
                {(delta >= 0 ? "+" : "") + (delta * 100).toFixed(2) + "pp"}
              </p>
            </div>
          </div>

          {/* Funnel bar chart */}
          <div className="rounded-lg border p-6">
            <h3 className="text-sm font-semibold mb-4">Funnel Steps</h3>
            <div className="space-y-4">
              {bucketed.map((step, i) => {
                const mobilePct = step1Mobile > 0 ? step.mobile / step1Mobile : 0;
                const desktopPct = step1Desktop > 0 ? step.desktop / step1Desktop : 0;
                const prevMobile = i > 0 ? bucketed[i - 1].mobile : step.mobile;
                const prevDesktop = i > 0 ? bucketed[i - 1].desktop : step.desktop;

                return (
                  <div key={step.name}>
                    <p className="text-xs font-medium text-muted-foreground mb-1">
                      {i + 1}. {step.name}
                    </p>
                    {/* Mobile bar */}
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs w-14 text-right text-muted-foreground">Mobile</span>
                      <div className="flex-1 h-5 bg-muted rounded overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded"
                          style={{ width: `${Math.max(mobilePct * 100, 1)}%` }}
                        />
                      </div>
                      <span className="text-xs w-36 text-muted-foreground">
                        {step.mobile.toLocaleString()} ({pct(step.mobile, step1Mobile)})
                        {i > 0 && <span className="ml-1 opacity-70">step {pct(step.mobile, prevMobile)}</span>}
                      </span>
                    </div>
                    {/* Desktop bar */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs w-14 text-right text-muted-foreground">Desktop</span>
                      <div className="flex-1 h-5 bg-muted rounded overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded"
                          style={{ width: `${Math.max(desktopPct * 100, 1)}%` }}
                        />
                      </div>
                      <span className="text-xs w-36 text-muted-foreground">
                        {step.desktop.toLocaleString()} ({pct(step.desktop, step1Desktop)})
                        {i > 0 && <span className="ml-1 opacity-70">step {pct(step.desktop, prevDesktop)}</span>}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Conversion table */}
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Step</th>
                  <th className="text-right px-4 py-3 font-medium text-blue-600">Mobile</th>
                  <th className="text-right px-4 py-3 font-medium text-green-600">Desktop</th>
                  <th className="text-right px-4 py-3 font-medium text-blue-600">Mobile Conv%</th>
                  <th className="text-right px-4 py-3 font-medium text-green-600">Desktop Conv%</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Delta</th>
                </tr>
              </thead>
              <tbody>
                {bucketed.map((step, i) => {
                  const prevM = i > 0 ? bucketed[i - 1].mobile : step.mobile;
                  const prevD = i > 0 ? bucketed[i - 1].desktop : step.desktop;
                  const mConv = prevM > 0 ? step.mobile / prevM : 0;
                  const dConv = prevD > 0 ? step.desktop / prevD : 0;
                  const d = mConv - dConv;

                  return (
                    <tr key={step.name} className="border-b last:border-0">
                      <td className="px-4 py-3">{i + 1}. {step.name}</td>
                      <td className="px-4 py-3 text-right">{step.mobile.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right">{step.desktop.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right">{i === 0 ? "—" : pct(step.mobile, prevM)}</td>
                      <td className="px-4 py-3 text-right">{i === 0 ? "—" : pct(step.desktop, prevD)}</td>
                      <td className={`px-4 py-3 text-right font-medium ${i === 0 ? "" : d >= 0 ? "text-green-600" : "text-red-600"}`}>
                        {i === 0 ? "—" : (d >= 0 ? "+" : "") + (d * 100).toFixed(1) + "pp"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
