import { create } from "zustand";

export type Reaction = "liked" | "disliked";

interface VehicleReactionsState {
  reactions: Record<string, Reaction>;
  setReaction: (id: string, reaction: Reaction) => Promise<void>;
  removeReaction: (id: string) => Promise<void>;
  getReaction: (id: string) => Reaction | undefined;
  hydrate: (reactions: Record<string, Reaction>) => void;
}

export const useVehicleReactions = create<VehicleReactionsState>()(
  (set, get) => ({
    reactions: {},

    setReaction: async (id, reaction) => {
      // Optimistic update
      set((state) => ({
        reactions: { ...state.reactions, [id]: reaction },
      }));
      try {
        await fetch("/api/user-reactions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ vehicleId: id, reaction }),
        });
      } catch {
        // Revert on failure
        set((state) => {
          const { [id]: _, ...rest } = state.reactions;
          return { reactions: rest };
        });
      }
    },

    removeReaction: async (id) => {
      const prev = get().reactions[id];
      // Optimistic update
      set((state) => {
        const { [id]: _, ...rest } = state.reactions;
        return { reactions: rest };
      });
      try {
        await fetch("/api/user-reactions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ vehicleId: id, remove: true }),
        });
      } catch {
        // Revert on failure
        if (prev) {
          set((state) => ({
            reactions: { ...state.reactions, [id]: prev },
          }));
        }
      }
    },

    getReaction: (id) => get().reactions[id],

    hydrate: (reactions) => set({ reactions }),
  })
);
