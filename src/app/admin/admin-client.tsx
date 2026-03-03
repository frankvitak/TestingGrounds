"use client";

import { useState } from "react";
import { Shield, Wrench, RotateCcw, FlaskConical, Globe, Building2, Users, Filter } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  useFeatureFlags,
  type FeatureFlags,
} from "@/lib/stores/feature-flags";
import { useDevTools } from "@/lib/stores/dev-tools";
import { useOTDStore } from "@/lib/stores/otd-store";
import { CTATestsTab } from "./cta-tests-tab";
import { TrafficSourcesTab } from "./traffic-sources-tab";
import { AllstateTab } from "./allstate-tab";
import { UsersTab } from "./users-tab";
import { NewCarFunnelTab } from "./new-car-funnel-tab";

const FLAG_LABELS: Record<keyof FeatureFlags, { label: string; description: string }> = {
  showProData: {
    label: "Pro Data",
    description: "Show invoice pricing, DOM, and other pro data on VDP",
  },
  enableFavorites: {
    label: "Favorites",
    description: "Enable save/favorite vehicle functionality",
  },
  enableSaveSearch: {
    label: "Save Search",
    description: "Enable save search functionality",
  },
  showStripeCTAs: {
    label: "Stripe CTAs",
    description: "Show Stripe checkout buttons for CarEdge Pro",
  },
  hideUnderpriced: {
    label: "Hide Underpriced",
    description: "Hide obviously wrong listings (new vehicles under $10k)",
  },
  enableLikeDislike: {
    label: "Like / Dislike",
    description: "Enable thumbs up/down reactions on vehicle cards with filtering",
  },
  enableNaturalSearch: {
    label: "Natural Search",
    description: "Show a natural language search bar above listings",
  },
  enableHotTakes: {
    label: "Hot Takes",
    description: "Enable tinder-style vehicle swiping mode in search results",
  },
};

interface AdminClientProps {
  email: string;
}

type Tab = "admin" | "cta-tests" | "traffic" | "allstate" | "users" | "new-car-funnel";

export function AdminClient({ email }: AdminClientProps) {
  const [activeTab, setActiveTab] = useState<Tab>("users");

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      {/* Fixed header + tabs */}
      <header className="shrink-0 border-b bg-background">
        <div className="flex items-center gap-3 px-6 pt-4 pb-2">
          <Shield className="size-5 text-primary" />
          <h1 className="text-lg font-semibold">Admin Panel</h1>
          <span className="ml-auto text-xs text-muted-foreground">{email}</span>
        </div>
        <div className="flex gap-1 px-6 pb-2">
          <button
            onClick={() => setActiveTab("users")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              activeTab === "users"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="size-3.5" />
            Users
          </button>
          <button
            onClick={() => setActiveTab("admin")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              activeTab === "admin"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Wrench className="size-3.5" />
            Settings
          </button>
          <button
            onClick={() => setActiveTab("cta-tests")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              activeTab === "cta-tests"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FlaskConical className="size-3.5" />
            CTA Tests
          </button>
          <button
            onClick={() => setActiveTab("traffic")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              activeTab === "traffic"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Globe className="size-3.5" />
            Traffic Sources
          </button>
          <button
            onClick={() => setActiveTab("allstate")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              activeTab === "allstate"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Building2 className="size-3.5" />
            Allstate
          </button>
          <button
            onClick={() => setActiveTab("new-car-funnel")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              activeTab === "new-car-funnel"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Filter className="size-3.5" />
            New Car Funnel
          </button>
        </div>
      </header>

      {/* Scrollable content area */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === "admin" ? (
          <div className="mx-auto max-w-2xl px-6 py-8">
            <AdminPanelContent email={email} />
          </div>
        ) : activeTab === "cta-tests" ? (
          <CTATestsTab />
        ) : activeTab === "traffic" ? (
          <TrafficSourcesTab />
        ) : activeTab === "allstate" ? (
          <AllstateTab />
        ) : activeTab === "new-car-funnel" ? (
          <NewCarFunnelTab />
        ) : (
          <UsersTab currentEmail={email} />
        )}
      </div>
    </div>
  );
}

function AdminPanelContent({ email }: { email: string }) {
  const flags = useFeatureFlags();
  const devTools = useDevTools();
  const otdStore = useOTDStore();

  const handleResetTestData = async () => {
    await otdStore.seedDemoData();
    alert(
      "Demo data seeded! 7 negotiations loaded:\n" +
      "- Camry, Accord, Outback, Mustang, Corvette → Has OTD\n" +
      "- CX-5, Tucson → Waiting for Dealer\n" +
      "- Other vehicles → No negotiation"
    );
  };

  return (
    <>
      <section className="mb-8">
        <h2 className="mb-4 text-lg font-medium">Feature Flags</h2>
        <div className="space-y-4">
          {(Object.keys(FLAG_LABELS) as (keyof FeatureFlags)[]).map((key) => (
            <div
              key={key}
              className="flex items-center justify-between rounded-lg border p-4"
            >
              <div>
                <p className="text-sm font-medium">{FLAG_LABELS[key].label}</p>
                <p className="text-xs text-muted-foreground">
                  {FLAG_LABELS[key].description}
                </p>
              </div>
              <Switch
                checked={flags[key]}
                onCheckedChange={(checked) => flags.setFlag(key, checked)}
              />
            </div>
          ))}
        </div>

        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={flags.resetFlags}
        >
          Reset all flags
        </Button>
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <Wrench className="size-5 text-primary" />
          <h2 className="text-lg font-medium">Dev Tools</h2>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <p className="text-sm font-medium">Mock Listings</p>
              <p className="text-xs text-muted-foreground">
                Use fake vehicle data instead of Typesense (for local development)
              </p>
            </div>
            <Switch
              checked={devTools.useMockListings}
              onCheckedChange={devTools.toggleMockListings}
            />
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={devTools.resetDevTools}
        >
          Reset dev tools
        </Button>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex items-center gap-2">
          <RotateCcw className="size-5 text-primary" />
          <h2 className="text-lg font-medium">Test Data</h2>
        </div>
        <div className="space-y-4 rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">
            Seed demo OTD negotiations matching db.ts data:
          </p>
          <ul className="text-sm space-y-1 text-muted-foreground">
            <li>✓ Camry: OTD $29,875 | Accord: OTD $31,500</li>
            <li>✓ Outback: OTD $38,200 | Mustang: OTD $33,100</li>
            <li>✓ Corvette: OTD $65,200</li>
            <li>✓ CX-5, Tucson: Pending (waiting for dealer)</li>
          </ul>
          <Button
            variant="default"
            size="sm"
            onClick={handleResetTestData}
            className="mt-4"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset Test Data
          </Button>
        </div>
      </section>
    </>
  );
}
