import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Negotiation {
  negotiationId: string;
  vin: string;
  status: "pending" | "has_otd";
  lowestOtdPrice?: number;
}

interface OTDState {
  // Map VIN to negotiation data
  negotiations: Record<string, Negotiation>;

  // Create a new negotiation for a VIN
  createNegotiation: (vin: string) => string;

  // Get negotiation for a VIN (if exists)
  getNegotiation: (vin: string) => Negotiation | undefined;

  // Get the status of a vehicle
  getStatus: (vin: string) => "none" | "pending" | "has_otd";

  // Get best OTD price for a VIN
  getBestOTD: (vin: string) => number | undefined;

  // Update negotiation status to has_otd with price
  setOTDPrice: (vin: string, price: number) => void;

  // Reset all negotiations
  resetNegotiations: () => void;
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
              [vin]: {
                ...neg,
                status: "has_otd",
                lowestOtdPrice: price,
              },
            },
          };
        });
      },

      resetNegotiations: () => {
        set({ negotiations: {} });
      },
    }),
    { name: "caredge-otd-store" }
  )
);
