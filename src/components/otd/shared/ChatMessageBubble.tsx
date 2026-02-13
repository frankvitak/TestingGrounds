/**
 * ChatMessageBubble — Renders a single chat message with sender avatar,
 * message content (with safe bold markdown), timestamp, and delivery status.
 *
 * Shared between the dashboard ChatInterface and the detail page VINChat
 * to eliminate rendering duplication.
 */
"use client";

import { Bot, User } from "lucide-react";
import { ChatMessage } from "@/lib/otd/db";
import { formatTime, formatDate, parseBoldMarkdown } from "@/lib/chat-utils";

interface ChatMessageBubbleProps {
  message: ChatMessage;
}

export default function ChatMessageBubble({ message }: ChatMessageBubbleProps) {
  const isUser = message.sender === "user";
  const parts = parseBoldMarkdown(message.message);

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      {/* Avatar */}
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isUser
            ? "bg-[var(--muted)]"
            : "bg-[var(--accent)]"
        }`}
      >
        {isUser ? (
          <User className="h-4 w-4 text-[var(--muted-foreground)]" />
        ) : (
          <Bot className="h-4 w-4 text-[var(--primary)]" />
        )}
      </div>

      {/* Bubble */}
      <div
        className={`max-w-[80%] rounded-lg px-3 py-2 ${
          isUser
            ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
            : "bg-[var(--muted)] text-[var(--foreground)]"
        }`}
      >
        {/* Message text — safe rendering, no dangerouslySetInnerHTML */}
        <p className="text-sm leading-relaxed">
          {parts.map((part, i) =>
            typeof part === "string" ? (
              part
            ) : (
              <strong key={i}>{part.bold}</strong>
            )
          )}
        </p>

        {/* Timestamp + delivery status */}
        <div
          className={`mt-1 flex items-center gap-1 text-xs ${
            isUser ? "text-white/60" : "text-[var(--muted-foreground)]"
          }`}
        >
          <span>
            {formatDate(message.timestamp)} {formatTime(message.timestamp)}
          </span>
          {isUser && (
            <span
              className={`ml-1 ${message.status === "read" ? "text-white/80" : ""}`}
              title={message.status}
            >
              {message.status === "read"
                ? "✓✓"
                : message.status === "delivered"
                  ? "✓✓"
                  : "✓"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
