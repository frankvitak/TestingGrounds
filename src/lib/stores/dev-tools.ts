/**
 * dev-tools.ts — Development and testing feature toggles
 *
 * These are not product features, but tools for developers and QA testers.
 * Uses Zustand with localStorage persistence.
 *
 * Access in components:
 * ```
 * const { useMockListings, toggleMockListings } = useDevTools();
 * ```
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface DevToolsState {
  /** Use fake vehicle data instead of Typesense (for local development) */
  useMockListings: boolean;
  /** Toggle mock listings on/off */
  toggleMockListings: () => void;
  /** Reset all dev tools to defaults */
  resetDevTools: () => void;
}

export const useDevTools = create<DevToolsState>()(
  persist(
    (set, get) => ({
      useMockListings: false,
      toggleMockListings: () => {
        const current = get().useMockListings;
        set({ useMockListings: !current });
      },
      resetDevTools: () => {
        set({ useMockListings: false });
      },
    }),
    { name: "caredge-dev-tools" }
  )
);
