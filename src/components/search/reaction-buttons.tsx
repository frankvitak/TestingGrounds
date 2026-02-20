"use client";

import { ThumbsUp, ThumbsDown } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { useVehicleReactions } from "@/lib/stores/vehicle-reactions";
import { useVehicleReactionsQuery } from "@/lib/hooks/use-vehicle-reactions";
import { useAuthModal } from "@/lib/hooks/use-auth-modal";
import { cn } from "@/lib/utils";

interface ReactionButtonsProps {
  vehicleId: string;
  position?: "top-right" | "top-left";
}

export function ReactionButtons({ vehicleId, position = "top-right" }: ReactionButtonsProps) {
  useVehicleReactionsQuery();
  const { isSignedIn, isLoaded } = useUser();
  const { openSignIn } = useAuthModal();
  const { reactions, setReaction, removeReaction } = useVehicleReactions();

  // Only show reactions for signed-in users
  const current = isSignedIn ? reactions[vehicleId] : undefined;

  const handleReaction = (reaction: "liked" | "disliked") => {
    if (!isLoaded || !isSignedIn) {
      openSignIn();
      return;
    }
    current === reaction ? removeReaction(vehicleId) : setReaction(vehicleId, reaction);
  };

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
          handleReaction("liked");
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
          handleReaction("disliked");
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
