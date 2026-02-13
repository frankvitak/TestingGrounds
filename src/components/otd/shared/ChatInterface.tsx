/**
 * ChatInterface — General-purpose AI chat panel used on the dashboard.
 *
 * Displays message history with user/AI bubbles (via ChatMessageBubble),
 * timestamps, and read receipts. Includes a text input with send button
 * and Enter key support.
 */
"use client";

import { useState } from "react";
import { Send, Bot } from "lucide-react";
import { ChatMessage } from "@/lib/otd/db";
import ChatMessageBubble from "./ChatMessageBubble";

interface ChatInterfaceProps {
  messages: ChatMessage[];
}

export default function ChatInterface({ messages }: ChatInterfaceProps) {
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (!input.trim()) return;
    // In a real app, this would send via API/WebSocket
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-full flex-col rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-sm">
      {/* Chat Header */}
      <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
        <Bot className="h-5 w-5 text-[var(--primary)]" />
        <h3 className="font-semibold text-[var(--foreground)]">
          Ask Your AI Agent
        </h3>
        <span className="ml-auto flex h-2 w-2 rounded-full bg-green-500" />
        <span className="text-xs text-[var(--muted-foreground)]">Online</span>
      </div>

      {/* Message History */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <Bot className="h-12 w-12 text-[var(--muted-foreground)] mb-3 opacity-50" />
            <p className="text-sm text-[var(--muted-foreground)]">
              Your AI agent is ready to help with your negotiations.
              <br />
              Ask a question to get started!
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessageBubble key={msg.id} message={msg} />
          ))
        )}
      </div>

      {/* Message Input */}
      <div className="border-t border-[var(--border)] p-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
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
