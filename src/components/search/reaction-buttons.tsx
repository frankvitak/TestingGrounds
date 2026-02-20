"use client";

import { ThumbsUp, ThumbsDown } from "lucide-react";
import { useVehicleReactions } from "@/lib/stores/vehicle-reactions";
import { cn } from "@/lib/utils";

interface ReactionButtonsProps {
  vehicleId: string;
  position?: "top-right" | "top-left";
}

export function ReactionButtons({ vehicleId, position = "top-right" }: ReactionButtonsProps) {
  const { reactions, setReaction, removeReaction } = useVehicleReactions();
  const current = reactions[vehicleId];

  return (
    <div
      className={cn(
        "absolute top-2 z-10 flex gap-1",
        position === "top-left" ? "left-2" : "right-2"
      )}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          current === "liked" ? removeReaction(vehicleId) : setReaction(vehicleId, "liked");
        }}
        className={cn(
          "flex size-8 items-center justify-center rounded-full backdrop-blur-sm transition-colors",
          current === "liked"
            ? "bg-green-500 text-white"
            : "bg-black/40 text-white hover:bg-green-500/80"
        )}
      >
        <ThumbsUp className="size-4" />
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          current === "disliked" ? removeReaction(vehicleId) : setReaction(vehicleId, "disliked");
        }}
        className={cn(
          "flex size-8 items-center justify-center rounded-full backdrop-blur-sm transition-colors",
          current === "disliked"
            ? "bg-red-500 text-white"
            : "bg-black/40 text-white hover:bg-red-500/80"
        )}
      >
        <ThumbsDown className="size-4" />
      </button>
    </div>
  );
}
