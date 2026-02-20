import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Reaction = "liked" | "disliked";

interface VehicleReactionsState {
  reactions: Record<string, Reaction>;
  setReaction: (id: string, reaction: Reaction) => void;
  removeReaction: (id: string) => void;
  getReaction: (id: string) => Reaction | undefined;
}

export const useVehicleReactions = create<VehicleReactionsState>()(
  persist(
    (set, get) => ({
      reactions: {},
      setReaction: (id, reaction) =>
        set((state) => ({
          reactions: { ...state.reactions, [id]: reaction },
        })),
      removeReaction: (id) =>
        set((state) => {
          const { [id]: _, ...rest } = state.reactions;
          return { reactions: rest };
        }),
      getReaction: (id) => get().reactions[id],
    }),
    { name: "caredge-vehicle-reactions" }
  )
);
