import { create } from "zustand";

interface UIState {
  isMobileFilterOpen: boolean;
  openMobileFilter: () => void;
  closeMobileFilter: () => void;
  toggleMobileFilter: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  isMobileFilterOpen: false,
  openMobileFilter: () => set({ isMobileFilterOpen: true }),
  closeMobileFilter: () => set({ isMobileFilterOpen: false }),
  toggleMobileFilter: () =>
    set((state) => ({ isMobileFilterOpen: !state.isMobileFilterOpen })),
}));
