import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface FeatureFlags {
  /** Show pro pricing data on VDP */
  showProData: boolean;
  /** Enable favorites / save vehicle */
  enableFavorites: boolean;
  /** Enable save search */
  enableSaveSearch: boolean;
  /** Show Stripe checkout CTAs */
  showStripeCTAs: boolean;
  /** Hide listings under $10k for new vehicles */
  hideUnderpriced: boolean;
  /** Enable like/dislike reactions on vehicle cards */
  enableLikeDislike: boolean;
  /** Enable natural language search bar */
  enableNaturalSearch: boolean;
  /** Enable Hot Takes tinder-style vehicle swiping */
  enableHotTakes: boolean;
}

interface FeatureFlagState extends FeatureFlags {
  setFlag: (flag: keyof FeatureFlags, value: boolean) => void;
  resetFlags: () => void;
}

const DEFAULT_FLAGS: FeatureFlags = {
  showProData: false,
  enableFavorites: false,
  enableSaveSearch: false,
  showStripeCTAs: false,
  hideUnderpriced: false,
  enableLikeDislike: false,
  enableNaturalSearch: true,
  enableHotTakes: true,
};

export const useFeatureFlags = create<FeatureFlagState>()(
  persist(
    (set) => ({
      ...DEFAULT_FLAGS,
      setFlag: (flag, value) => set({ [flag]: value }),
      resetFlags: () => set(DEFAULT_FLAGS),
    }),
    { name: "caredge-feature-flags" }
  )
);
