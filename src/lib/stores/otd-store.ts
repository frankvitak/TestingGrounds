import { create } from "zustand";

export interface Negotiation {
  negotiationId: string;
  vin: string;
  status: "pending" | "has_otd";
  lowestOtdPrice?: number;
}

interface OTDState {
  negotiations: Record<string, Negotiation>;
  createNegotiation: (vin: string) => Promise<string>;
  getNegotiation: (vin: string) => Negotiation | undefined;
  getStatus: (vin: string) => "none" | "pending" | "has_otd";
  getBestOTD: (vin: string) => number | undefined;
  setOTDPrice: (vin: string, price: number) => Promise<void>;
  resetNegotiations: () => Promise<void>;
  seedDemoData: () => Promise<void>;
  hydrate: (negotiations: Record<string, Negotiation>) => void;
}

export const useOTDStore = create<OTDState>()(
  (set, get) => ({
    negotiations: {},

    createNegotiation: async (vin) => {
      // Optimistic: generate a temp ID
      const tempId = `neg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      set((state) => ({
        negotiations: {
          ...state.negotiations,
          [vin]: { negotiationId: tempId, vin, status: "pending" },
        },
      }));

      try {
        const res = await fetch("/api/user-negotiations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "create", vin }),
        });
        if (res.ok) {
          const data = await res.json();
          // Use the server-generated ID
          set({ negotiations: data.negotiations });
          return data.negotiationId;
        }
      } catch {
        // Keep optimistic state
      }
      return tempId;
    },

    getNegotiation: (vin) => get().negotiations[vin],

    getStatus: (vin) => {
      const neg = get().negotiations[vin];
      if (!neg) return "none";
      return neg.status;
    },

    getBestOTD: (vin) => get().negotiations[vin]?.lowestOtdPrice,

    setOTDPrice: async (vin, price) => {
      set((state) => {
        const neg = state.negotiations[vin];
        if (!neg) return state;
        return {
          negotiations: {
            ...state.negotiations,
            [vin]: { ...neg, status: "has_otd", lowestOtdPrice: price },
          },
        };
      });

      try {
        await fetch("/api/user-negotiations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "setPrice", vin, price }),
        });
      } catch {
        // Keep optimistic state
      }
    },

    resetNegotiations: async () => {
      set({ negotiations: {} });
      try {
        await fetch("/api/user-negotiations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "reset" }),
        });
      } catch {
        // Keep optimistic state
      }
    },

    seedDemoData: async () => {
      try {
        const res = await fetch("/api/user-negotiations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "seed" }),
        });
        if (res.ok) {
          const data = await res.json();
          set({ negotiations: data.negotiations });
          return;
        }
      } catch {
        // Fallback handled below
      }
    },

    hydrate: (negotiations) => set({ negotiations }),
  })
);
