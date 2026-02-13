/**
 * VINChat — Vehicle-specific chat panel for the negotiation detail page.
 *
 * Builds on the shared ChatMessageBubble for message rendering, and adds
 * a VIN badge in the header, a "Send to general chat" toggle, and
 * vehicle-specific placeholder text.
 */
"use client";

import { useState } from "react";
import { Send, Car } from "lucide-react";
import { ChatMessage } from "@/lib/otd/db";
import ChatMessageBubble from "@/components/otd/shared/ChatMessageBubble";

interface VINChatProps {
  messages: ChatMessage[];
  vin: string;
  vehicleTitle: string;
}

export default function VINChat({ messages, vin, vehicleTitle }: VINChatProps) {
  const [input, setInput] = useState("");
  const [sendToGeneral, setSendToGeneral] = useState(false);

  const handleSend = () => {
    if (!input.trim()) return;
    // In production, this would send via API with the VIN context
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  /** Truncated VIN for compact display (last 8 characters). */
  const shortVin = vin.slice(-8);

  return (
    <div className="flex h-full flex-col rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-sm">
      {/* Chat Header with VIN badge */}
      <div className="border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-2">
          <Car className="h-5 w-5 text-[var(--primary)]" />
          <h3 className="font-semibold text-[var(--foreground)] text-sm truncate">
            Chat About {vehicleTitle}
          </h3>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="inline-flex items-center rounded bg-[var(--muted)] px-1.5 py-0.5 text-xs font-mono text-[var(--muted-foreground)]">
            VIN: ...{shortVin}
          </span>
          <span className="flex h-2 w-2 rounded-full bg-green-500" />
          <span className="text-xs text-[var(--muted-foreground)]">Online</span>
        </div>
      </div>

      {/* Message History */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <Car className="h-12 w-12 text-[var(--muted-foreground)] mb-3 opacity-50" />
            <p className="text-sm text-[var(--muted-foreground)]">
              Ask questions about this specific vehicle.
              <br />
              Your AI agent has full context on this negotiation.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessageBubble key={msg.id} message={msg} />
          ))
        )}
      </div>

      {/* Message Input with general chat toggle */}
      <div className="border-t border-[var(--border)] p-3">
        <div className="flex items-center gap-2 mb-2">
          <label className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={sendToGeneral}
              onChange={(e) => setSendToGeneral(e.target.checked)}
              className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] h-3.5 w-3.5"
            />
            Send to general chat
          </label>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask about this ${vehicleTitle.split(" ").slice(-2).join(" ")}...`}
            className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
          <button
            onClick={handleSend}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
