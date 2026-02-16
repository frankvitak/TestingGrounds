import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Negotiation {
  negotiationId: string;
  vin: string;
  status: "pending" | "has_otd";
  lowestOtdPrice?: number;
}

/**
 * Demo negotiations pre-seeded from db.ts.
 * Maps VIN → Zustand negotiation state so VDP CTAs reflect the demo scenario.
 */
const DEMO_NEGOTIATIONS: Record<string, Negotiation> = {
  // neg-001: Toyota Camry — Offer Pending Approval, OTD $29,875
  "4T1BF1FK5FU123456": {
    negotiationId: "neg-001",
    vin: "4T1BF1FK5FU123456",
    status: "has_otd",
    lowestOtdPrice: 29875,
  },
  // neg-002: Honda Accord — Negotiating, OTD $31,500
  "1HGCV1F34PA012345": {
    negotiationId: "neg-002",
    vin: "1HGCV1F34PA012345",
    status: "has_otd",
    lowestOtdPrice: 31500,
  },
  // neg-003: Mazda CX-5 — Waiting for Dealer Response, no OTD yet
  "JM3KFBCM5R0234567": {
    negotiationId: "neg-003",
    vin: "JM3KFBCM5R0234567",
    status: "pending",
  },
  // neg-004: Subaru Outback — Negotiating, OTD $38,200
  "4S4BTANC4R3345678": {
    negotiationId: "neg-004",
    vin: "4S4BTANC4R3345678",
    status: "has_otd",
    lowestOtdPrice: 38200,
  },
  // neg-005: Hyundai Tucson — Waiting for Dealer Response
  "KM8J3CA46RU456789": {
    negotiationId: "neg-005",
    vin: "KM8J3CA46RU456789",
    status: "pending",
  },
  // neg-006: Ford Mustang — Offer Pending Approval, OTD $33,100
  "1FA6P8TH5R5567890": {
    negotiationId: "neg-006",
    vin: "1FA6P8TH5R5567890",
    status: "has_otd",
    lowestOtdPrice: 33100,
  },
  // neg-007: Corvette — Negotiating, OTD $65,200
  "1G1YB2D48R5678901": {
    negotiationId: "neg-007",
    vin: "1G1YB2D48R5678901",
    status: "has_otd",
    lowestOtdPrice: 65200,
  },
};

interface OTDState {
  negotiations: Record<string, Negotiation>;
  createNegotiation: (vin: string) => string;
  getNegotiation: (vin: string) => Negotiation | undefined;
  getStatus: (vin: string) => "none" | "pending" | "has_otd";
  getBestOTD: (vin: string) => number | undefined;
  setOTDPrice: (vin: string, price: number) => void;
  resetNegotiations: () => void;
  seedDemoData: () => void;
}

export const useOTDStore = create<OTDState>()(
  persist(
    (set, get) => ({
      negotiations: {},

      createNegotiation: (vin) => {
        const negId = `neg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        set((state) => ({
          negotiations: {
            ...state.negotiations,
            [vin]: {
              negotiationId: negId,
              vin,
              status: "pending",
            },
          },
        }));
        return negId;
      },

      getNegotiation: (vin) => {
        return get().negotiations[vin];
      },

      getStatus: (vin) => {
        const neg = get().negotiations[vin];
        if (!neg) return "none";
        return neg.status;
      },

      getBestOTD: (vin) => {
        const neg = get().negotiations[vin];
        return neg?.lowestOtdPrice;
      },

      setOTDPrice: (vin, price) => {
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
      },

      resetNegotiations: () => {
        set({ negotiations: {} });
      },

      seedDemoData: () => {
        set({ negotiations: { ...DEMO_NEGOTIATIONS } });
      },
    }),
    { name: "caredge-otd-store" }
  )
);
