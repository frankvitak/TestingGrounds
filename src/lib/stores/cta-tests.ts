import { create } from "zustand";

export interface CTAVariant {
  id: string;
  label: string;
  /** ISO date string when created */
  createdAt: string;
}

interface CTAVariantData {
  listingVariants: CTAVariant[];
  activeListingId: string;
  vdpVariants: CTAVariant[];
  activeVdpId: string;
  vdpOtdCellVariants: CTAVariant[];
  activeVdpOtdCellId: string;
}

interface CTATestState extends CTAVariantData {
  // --- Actions ---
  addListingVariant: (label: string) => Promise<string>;
  removeListingVariant: (id: string) => Promise<void>;
  setActiveListingId: (id: string) => Promise<void>;

  addVdpVariant: (label: string) => Promise<string>;
  removeVdpVariant: (id: string) => Promise<void>;
  setActiveVdpId: (id: string) => Promise<void>;

  addVdpOtdCellVariant: (label: string) => Promise<string>;
  removeVdpOtdCellVariant: (id: string) => Promise<void>;
  setActiveVdpOtdCellId: (id: string) => Promise<void>;

  getActiveListingLabel: () => string;
  getActiveVdpLabel: () => string;
  getActiveVdpOtdCellLabel: () => string;

  hydrate: (data: CTAVariantData) => void;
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

/** Post the full state to the server and return the saved data */
async function saveToServer(data: CTAVariantData): Promise<CTAVariantData> {
  const res = await fetch("/api/cta-variants", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save CTA variants");
  return res.json();
}

function getVariantData(state: CTATestState): CTAVariantData {
  return {
    listingVariants: state.listingVariants,
    activeListingId: state.activeListingId,
    vdpVariants: state.vdpVariants,
    activeVdpId: state.activeVdpId,
    vdpOtdCellVariants: state.vdpOtdCellVariants,
    activeVdpOtdCellId: state.activeVdpOtdCellId,
  };
}

export const useCTATests = create<CTATestState>()((set, get) => ({
  listingVariants: DEFAULT_LISTING,
  activeListingId: "listing-default",
  vdpVariants: DEFAULT_VDP,
  activeVdpId: "vdp-default",
  vdpOtdCellVariants: DEFAULT_VDP_OTD_CELL,
  activeVdpOtdCellId: "vdp-otd-cell-default",

  hydrate: (data) => set(data),

  addListingVariant: async (label) => {
    const id = `listing-${Date.now()}`;
    const variant = { id, label, createdAt: new Date().toISOString().slice(0, 10) };
    set((s) => ({ listingVariants: [...s.listingVariants, variant] }));
    await saveToServer(getVariantData(get()));
    return id;
  },

  removeListingVariant: async (id) => {
    const s = get();
    if (s.listingVariants.length <= 1 || s.activeListingId === id) return;
    set((s) => ({ listingVariants: s.listingVariants.filter((v) => v.id !== id) }));
    await saveToServer(getVariantData(get()));
  },

  setActiveListingId: async (id) => {
    set({ activeListingId: id });
    await saveToServer(getVariantData(get()));
  },

  addVdpVariant: async (label) => {
    const id = `vdp-${Date.now()}`;
    const variant = { id, label, createdAt: new Date().toISOString().slice(0, 10) };
    set((s) => ({ vdpVariants: [...s.vdpVariants, variant] }));
    await saveToServer(getVariantData(get()));
    return id;
  },

  removeVdpVariant: async (id) => {
    const s = get();
    if (s.vdpVariants.length <= 1 || s.activeVdpId === id) return;
    set((s) => ({ vdpVariants: s.vdpVariants.filter((v) => v.id !== id) }));
    await saveToServer(getVariantData(get()));
  },

  setActiveVdpId: async (id) => {
    set({ activeVdpId: id });
    await saveToServer(getVariantData(get()));
  },

  addVdpOtdCellVariant: async (label) => {
    const id = `vdp-otd-cell-${Date.now()}`;
    const variant = { id, label, createdAt: new Date().toISOString().slice(0, 10) };
    set((s) => ({ vdpOtdCellVariants: [...s.vdpOtdCellVariants, variant] }));
    await saveToServer(getVariantData(get()));
    return id;
  },

  removeVdpOtdCellVariant: async (id) => {
    const s = get();
    if (s.vdpOtdCellVariants.length <= 1 || s.activeVdpOtdCellId === id) return;
    set((s) => ({ vdpOtdCellVariants: s.vdpOtdCellVariants.filter((v) => v.id !== id) }));
    await saveToServer(getVariantData(get()));
  },

  setActiveVdpOtdCellId: async (id) => {
    set({ activeVdpOtdCellId: id });
    await saveToServer(getVariantData(get()));
  },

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
}));
