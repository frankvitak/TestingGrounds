"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Shield } from "lucide-react";

const GRADE_CONFIG = {
  A: { shield: "text-green-600", letter: "text-green-950", bar: "bg-green-500" },
  B: { shield: "text-blue-500", letter: "text-blue-950", bar: "bg-blue-500" },
  C: { shield: "text-yellow-500", letter: "text-yellow-950", bar: "bg-yellow-500" },
  D: { shield: "text-orange-500", letter: "text-orange-950", bar: "bg-orange-500" },
} as const;

function getConfig(grade: string) {
  return GRADE_CONFIG[grade as keyof typeof GRADE_CONFIG] ?? GRADE_CONFIG.D;
}

/** Deterministic breakdown from a score (consistent per score value) */
function getBreakdown(score: number) {
  return [
    { label: "Price Transparency", value: Math.min(100, Math.round(score * 1.02 + 1)) },
    { label: "Listing Accuracy", value: Math.min(100, Math.round(score * 0.95 - 2)) },
    { label: "Fee Disclosure", value: Math.min(100, Math.round(score * 0.97)) },
    { label: "Responsiveness", value: Math.min(100, Math.round(score * 1.01 + 2)) },
  ];
}

/** Deterministic transparency score from dealer name */
export function getDealerTransparency(dealerName: string): { score: number; grade: string } {
  let hash = 0;
  for (let i = 0; i < dealerName.length; i++) {
    hash = ((hash << 5) - hash + dealerName.charCodeAt(i)) | 0;
  }
  const score = 65 + Math.abs(hash % 30); // 65-94
  const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : "D";
  return { score, grade };
}

function TooltipPopup({ score, grade, pos }: { score: number; grade: string; pos: { x: number; y: number } }) {
  const config = getConfig(grade);
  const breakdown = getBreakdown(score);

  return createPortal(
    <div
      className="fixed z-[9999] pointer-events-none w-52 rounded-lg border bg-card p-3 shadow-lg"
      style={{ left: pos.x, top: pos.y, transform: "translate(-50%, -100%) translateY(-8px)" }}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-foreground">Transparency Score</span>
        <span className="text-sm font-bold text-foreground">{score}/100</span>
      </div>
      <div className="flex flex-col gap-1.5">
        {breakdown.map((item) => (
          <div key={item.label}>
            <div className="flex justify-between text-[10px] text-muted-foreground mb-0.5">
              <span>{item.label}</span>
              <span className="font-medium">{item.value}</span>
            </div>
            <div className="h-1 rounded-full bg-muted">
              <div className={`h-1 rounded-full ${config.bar}`} style={{ width: `${item.value}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>,
    document.body
  );
}

function useTooltipPosition() {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const handlers = {
    onMouseEnter: () => {
      const rect = ref.current?.getBoundingClientRect();
      if (rect) setPos({ x: rect.left + rect.width / 2, y: rect.top });
    },
    onMouseLeave: () => setPos(null),
  };

  return { ref, pos, handlers };
}

/** Compact shield icon with hover tooltip — for vehicle cards and similar car cards */
export function CompactTransparencyBadge({
  score,
  grade,
  size = "md",
}: {
  score: number;
  grade: string;
  size?: "sm" | "md";
}) {
  const { ref, pos, handlers } = useTooltipPosition();
  const config = getConfig(grade);
  const sizeClass = size === "sm" ? "w-7 h-7" : "w-10 h-10";
  const textClass = size === "sm" ? "text-[10px]" : "text-base";

  return (
    <>
      <div
        ref={ref}
        className={`relative flex items-center justify-center ${sizeClass} cursor-default shrink-0`}
        {...handlers}
      >
        <Shield className={`${sizeClass} ${config.shield} fill-current`} />
        <span className={`absolute ${textClass} font-bold ${config.letter} drop-shadow-sm`} style={{ marginTop: '2px' }}>
          {grade}
        </span>
      </div>
      {pos && <TooltipPopup score={score} grade={grade} pos={pos} />}
    </>
  );
}

/** Larger badge with label text + hover tooltip — for VDP header */
export function TransparencyBadge({ score, grade }: { score: number; grade: string }) {
  const { ref, pos, handlers } = useTooltipPosition();
  const config = getConfig(grade);

  return (
    <>
      <div
        ref={ref}
        className="inline-flex items-center gap-2.5 rounded-lg border bg-muted/40 px-3 py-2 cursor-default"
        {...handlers}
      >
        <div className="relative flex items-center justify-center w-10 h-10">
          <Shield className={`w-10 h-10 ${config.shield} fill-current`} />
          <span className={`absolute text-sm font-black ${config.letter}`} style={{ marginTop: '2px' }}>
            {grade}
          </span>
        </div>
        <div className="leading-none">
          <p className="text-[10px] text-muted-foreground">Transparency</p>
          <p className="text-sm font-bold">{score}/100</p>
        </div>
      </div>
      {pos && <TooltipPopup score={score} grade={grade} pos={pos} />}
    </>
  );
}
