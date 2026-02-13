/**
 * chat-utils.ts — Shared formatting helpers for chat components.
 *
 * Used by both the dashboard ChatInterface and the detail page VINChat
 * to ensure consistent timestamp formatting and message rendering.
 */

/** Formats a timestamp string as a short time (e.g. "2:30 PM"). */
export function formatTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** Formats a timestamp string as a short date (e.g. "Feb 12"). */
export function formatDate(timestamp: string): string {
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/**
 * Formats a date as "X days ago", "2 hours ago", etc.
 * Replacement for date-fns formatDistanceToNow (without the dependency).
 */
export function formatDistanceToNow(
  date: Date,
  options?: { addSuffix?: boolean }
): string {
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) {
    const result = `${interval} year${interval === 1 ? "" : "s"}`;
    return options?.addSuffix ? `${result} ago` : result;
  }

  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) {
    const result = `${interval} month${interval === 1 ? "" : "s"}`;
    return options?.addSuffix ? `${result} ago` : result;
  }

  interval = Math.floor(seconds / 86400);
  if (interval >= 1) {
    const result = `${interval} day${interval === 1 ? "" : "s"}`;
    return options?.addSuffix ? `${result} ago` : result;
  }

  interval = Math.floor(seconds / 3600);
  if (interval >= 1) {
    const result = `${interval} hour${interval === 1 ? "" : "s"}`;
    return options?.addSuffix ? `${result} ago` : result;
  }

  interval = Math.floor(seconds / 60);
  if (interval >= 1) {
    const result = `${interval} minute${interval === 1 ? "" : "s"}`;
    return options?.addSuffix ? `${result} ago` : result;
  }

  const result = "now";
  return options?.addSuffix ? `just ${result}` : result;
}

/**
 * Safely renders a simple markdown-like string by converting **bold** markers
 * into <strong> tags. Only processes bold — no arbitrary HTML is allowed.
 *
 * Returns an array of React nodes (strings and JSX elements) that can be
 * rendered directly without dangerouslySetInnerHTML.
 */
export function parseBoldMarkdown(text: string): (string | { bold: string })[] {
  const parts: (string | { bold: string })[] = [];
  const regex = /\*\*(.*?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    // Text before the match
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    // Bold segment
    parts.push({ bold: match[1] });
    lastIndex = regex.lastIndex;
  }

  // Remaining text after last match
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}
