/**
 * ============================================================================
 * TESTING ONLY — ResetTestDataButton
 * ============================================================================
 *
 * This component is a developer / QA helper that resets all persisted offer
 * states in localStorage so the accept-offer flow can be tested repeatedly.
 *
 * HOW TO REMOVE (before shipping to production):
 *   1. Delete this file (src/components/otd/dashboard/ResetTestDataButton.tsx)
 *   2. Remove the import + <ResetTestDataButton /> from src/app/otd/page.tsx
 * ============================================================================
 */
"use client";

import { RotateCcw } from "lucide-react";

export default function ResetTestDataButton() {
  const handleReset = () => {
    // Clear all offer-state-* keys from localStorage
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("offer-state-")) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));

    // Reload so every component re-reads fresh state
    window.location.reload();
  };

  return (
    <button
      onClick={handleReset}
      className="inline-flex items-center gap-1.5 rounded-md border-2 border-dashed border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100 transition-colors"
      title="Clears all offer-state localStorage keys and reloads"
    >
      <RotateCcw className="h-3 w-3" />
      Reset Test Data
    </button>
  );
}
