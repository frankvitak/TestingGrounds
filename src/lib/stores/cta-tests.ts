import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CTAVariant {
  id: string;
  label: string;
  /** ISO date string when created */
  createdAt: string;
}

/** One click record per session per CTA */
export interface CTAClick {
  ctaId: string;
  /** ISO date string (date only, e.g. "2026-02-13") */
  date: string;
  sessionId: string;
}

interface CTATestState {
  // --- Listing CTA variants ---
  listingVariants: CTAVariant[];
  activeListingId: string;

  // --- VDP CTA variants ---
  vdpVariants: CTAVariant[];
  activeVdpId: string;

  // --- Click tracking ---
  clicks: CTAClick[];
  /** Set of `${ctaId}:${sessionId}` to deduplicate */
  clickedSessions: string[];

  // --- Actions ---
  addListingVariant: (label: string) => string;
  removeListingVariant: (id: string) => void;
  setActiveListingId: (id: string) => void;

  addVdpVariant: (label: string) => string;
  removeVdpVariant: (id: string) => void;
  setActiveVdpId: (id: string) => void;

  trackClick: (ctaId: string, sessionId: string) => void;

  getActiveListingLabel: () => string;
  getActiveVdpLabel: () => string;
}

/** Max click records to keep in localStorage (rolling window) */
const MAX_CLICKS = 5000;
const MAX_SESSIONS = 5000;

const DEFAULT_LISTING: CTAVariant[] = [
  { id: "listing-default", label: "Get Your Verified OTD", createdAt: "2026-01-01" },
];

const DEFAULT_VDP: CTAVariant[] = [
  { id: "vdp-default", label: "Get Your Verified OTD", createdAt: "2026-01-01" },
];

export const useCTATests = create<CTATestState>()(
  persist(
    (set, get) => ({
      listingVariants: DEFAULT_LISTING,
      activeListingId: "listing-default",
      vdpVariants: DEFAULT_VDP,
      activeVdpId: "vdp-default",
      clicks: [],
      clickedSessions: [],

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

      trackClick: (ctaId, sessionId) => {
        const key = `${ctaId}:${sessionId}`;
        const s = get();
        if (s.clickedSessions.includes(key)) return; // already counted
        const date = new Date().toISOString().slice(0, 10);
        const newClicks = [...s.clicks, { ctaId, date, sessionId }];
        const newSessions = [...s.clickedSessions, key];
        set({
          clicks: newClicks.length > MAX_CLICKS ? newClicks.slice(-MAX_CLICKS) : newClicks,
          clickedSessions: newSessions.length > MAX_SESSIONS ? newSessions.slice(-MAX_SESSIONS) : newSessions,
        });
      },

      getActiveListingLabel: () => {
        const s = get();
        return s.listingVariants.find((v) => v.id === s.activeListingId)?.label ?? "Get Your Verified OTD";
      },

      getActiveVdpLabel: () => {
        const s = get();
        return s.vdpVariants.find((v) => v.id === s.activeVdpId)?.label ?? "Get Your Verified OTD";
      },
    }),
    { name: "caredge-cta-tests" }
  )
);

// Session ID: generated once per browser tab/session
let _sessionId: string | null = null;
export function getSessionId(): string {
  if (_sessionId) return _sessionId;
  if (typeof window !== "undefined") {
    _sessionId = sessionStorage.getItem("caredge-session-id");
    if (!_sessionId) {
      _sessionId = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem("caredge-session-id", _sessionId);
    }
  } else {
    _sessionId = "ssr";
  }
  return _sessionId;
}
