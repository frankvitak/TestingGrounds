"use client";

import { ThumbsUp, ThumbsDown, Minus } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { useAuthModal } from "@/lib/hooks/use-auth-modal";
import { FilterSection } from "./shared";
import { cn } from "@/lib/utils";

export type ReactionFilterValue = "liked" | "disliked" | "new";

interface ReactionFilterProps {
  selected: Set<ReactionFilterValue>;
  onChange: (selected: Set<ReactionFilterValue>) => void;
  headerExtra?: React.ReactNode;
}

const OPTIONS: { value: ReactionFilterValue; label: string; icon: typeof ThumbsUp }[] = [
  { value: "liked", label: "Liked", icon: ThumbsUp },
  { value: "new", label: "New", icon: Minus },
  { value: "disliked", label: "Disliked", icon: ThumbsDown },
];

export function ReactionFilter({ selected, onChange, headerExtra }: ReactionFilterProps) {
  const { isSignedIn, isLoaded } = useUser();
  const { openSignIn } = useAuthModal();
  const allSelected = selected.size === 3;

  const toggle = (value: ReactionFilterValue) => {
    if (!isLoaded || !isSignedIn) {
      openSignIn();
      return;
    }
    const next = new Set(selected);
    if (next.has(value)) {
      if (next.size > 1) next.delete(value);
    } else {
      next.add(value);
    }
    onChange(next);
  };

  return (
    <FilterSection
      label="Reactions"
      onClear={!allSelected ? () => onChange(new Set(["liked", "disliked", "new"])) : undefined}
      headerExtra={headerExtra}
    >
      <div className="flex gap-2">
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            onClick={() => toggle(value)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors",
              selected.has(value)
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:bg-accent"
            )}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        ))}
      </div>
    </FilterSection>
  );
}
