"use client";

import { useState } from "react";
import { Shield, Wrench, RotateCcw, FlaskConical } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  useFeatureFlags,
  type FeatureFlags,
} from "@/lib/stores/feature-flags";
import { useDevTools } from "@/lib/stores/dev-tools";
import { useOTDStore } from "@/lib/stores/otd-store";
import { CTATestsTab } from "./cta-tests-tab";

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
};

interface AdminClientProps {
  email: string;
}

type Tab = "admin" | "cta-tests";

export function AdminClient({ email }: AdminClientProps) {
  const [activeTab, setActiveTab] = useState<Tab>("admin");

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="mb-6 flex items-center gap-3">
        <Shield className="size-6 text-primary" />
        <h1 className="text-2xl font-semibold">Admin Panel</h1>
      </div>

      <p className="mb-6 text-sm text-muted-foreground">Signed in as {email}</p>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg bg-muted p-1 mb-8">
        <button
          onClick={() => setActiveTab("admin")}
          className={`flex-1 flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            activeTab === "admin"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Wrench className="size-4" />
          Admin Panel
        </button>
        <button
          onClick={() => setActiveTab("cta-tests")}
          className={`flex-1 flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            activeTab === "cta-tests"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FlaskConical className="size-4" />
          CTA Tests
        </button>
      </div>

      {activeTab === "admin" ? (
        <AdminPanelContent email={email} />
      ) : (
        <CTATestsTab />
      )}
    </div>
  );
}

function AdminPanelContent({ email }: { email: string }) {
  const flags = useFeatureFlags();
  const devTools = useDevTools();
  const otdStore = useOTDStore();

  const handleResetTestData = () => {
    otdStore.resetNegotiations();
    otdStore.createNegotiation("1G1YB2D48R5678901");
    otdStore.createNegotiation("4T1BF1FK5FU123456");
    otdStore.setOTDPrice("4T1BF1FK5FU123456", 26500);
    alert("Test data reset! Check the listings for:\n- Corvette: Waiting for Dealer\n- Camry: Best OTD $26,500");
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
            Initialize test OTD negotiations for the mock vehicles:
          </p>
          <ul className="text-sm space-y-2 text-muted-foreground">
            <li>✓ Corvette (mock-002): Pending negotiation</li>
            <li>✓ Camry (mock-003): Has OTD offer ($26,500)</li>
            <li>✓ Other vehicles: No negotiation</li>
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
