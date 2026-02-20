import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CTAVariant {
  id: string;
  label: string;
  /** ISO date string when created */
  createdAt: string;
}

interface CTATestState {
  // --- Listing CTA variants ---
  listingVariants: CTAVariant[];
  activeListingId: string;

  // --- VDP Market Insights CTA variants ---
  vdpVariants: CTAVariant[];
  activeVdpId: string;

  // --- VDP OTD Cell CTA variants ---
  vdpOtdCellVariants: CTAVariant[];
  activeVdpOtdCellId: string;

  // --- Actions ---
  addListingVariant: (label: string) => string;
  removeListingVariant: (id: string) => void;
  setActiveListingId: (id: string) => void;

  addVdpVariant: (label: string) => string;
  removeVdpVariant: (id: string) => void;
  setActiveVdpId: (id: string) => void;

  addVdpOtdCellVariant: (label: string) => string;
  removeVdpOtdCellVariant: (id: string) => void;
  setActiveVdpOtdCellId: (id: string) => void;

  getActiveListingLabel: () => string;
  getActiveVdpLabel: () => string;
  getActiveVdpOtdCellLabel: () => string;
}

const DEFAULT_LISTING: CTAVariant[] = [
  { id: "listing-default", label: "Get Your Verified OTD", createdAt: "2026-01-01" },
];

const DEFAULT_VDP: CTAVariant[] = [
  { id: "vdp-default", label: "Get Your Verified OTD", createdAt: "2026-01-01" },
];

const DEFAULT_VDP_OTD_CELL: CTAVariant[] = [
  { id: "vdp-otd-cell-default", label: "GET OTD", createdAt: "2026-01-01" },
];

export const useCTATests = create<CTATestState>()(
  persist(
    (set, get) => ({
      listingVariants: DEFAULT_LISTING,
      activeListingId: "listing-default",
      vdpVariants: DEFAULT_VDP,
      activeVdpId: "vdp-default",
      vdpOtdCellVariants: DEFAULT_VDP_OTD_CELL,
      activeVdpOtdCellId: "vdp-otd-cell-default",

      addListingVariant: (label) => {
        const id = `listing-${Date.now()}`;
        set((s) => ({
          listingVariants: [
            ...s.listingVariants,
            { id, label, createdAt: new Date().toISOString().slice(0, 10) },
          ],
        }));
        return id;
      },

      removeListingVariant: (id) => {
        const s = get();
        if (s.listingVariants.length <= 1) return;
        if (s.activeListingId === id) return; // can't remove active
        set((s) => ({
          listingVariants: s.listingVariants.filter((v) => v.id !== id),
        }));
      },

      setActiveListingId: (id) => set({ activeListingId: id }),

      addVdpVariant: (label) => {
        const id = `vdp-${Date.now()}`;
        set((s) => ({
          vdpVariants: [
            ...s.vdpVariants,
            { id, label, createdAt: new Date().toISOString().slice(0, 10) },
          ],
        }));
        return id;
      },

      removeVdpVariant: (id) => {
        const s = get();
        if (s.vdpVariants.length <= 1) return;
        if (s.activeVdpId === id) return;
        set((s) => ({
          vdpVariants: s.vdpVariants.filter((v) => v.id !== id),
        }));
      },

      setActiveVdpId: (id) => set({ activeVdpId: id }),

      addVdpOtdCellVariant: (label) => {
        const id = `vdp-otd-cell-${Date.now()}`;
        set((s) => ({
          vdpOtdCellVariants: [
            ...s.vdpOtdCellVariants,
            { id, label, createdAt: new Date().toISOString().slice(0, 10) },
          ],
        }));
        return id;
      },

      removeVdpOtdCellVariant: (id) => {
        const s = get();
        if (s.vdpOtdCellVariants.length <= 1) return;
        if (s.activeVdpOtdCellId === id) return;
        set((s) => ({
          vdpOtdCellVariants: s.vdpOtdCellVariants.filter((v) => v.id !== id),
        }));
      },

      setActiveVdpOtdCellId: (id) => set({ activeVdpOtdCellId: id }),

      getActiveListingLabel: () => {
        const s = get();
        return s.listingVariants.find((v) => v.id === s.activeListingId)?.label ?? "Get Your Verified OTD";
      },

      getActiveVdpLabel: () => {
        const s = get();
        return s.vdpVariants.find((v) => v.id === s.activeVdpId)?.label ?? "Get Your Verified OTD";
      },

      getActiveVdpOtdCellLabel: () => {
        const s = get();
        return s.vdpOtdCellVariants.find((v) => v.id === s.activeVdpOtdCellId)?.label ?? "GET OTD";
      },
    }),
    { name: "caredge-cta-tests" }
  )
);
