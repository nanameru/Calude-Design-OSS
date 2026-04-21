"use client";

import type { ContentBlock } from "@/lib/llm/content";

export interface ChatStreamHandlers {
  onText: (chunk: string) => void;
  onDone: (stopReason: string | null) => void;
  onError: (detail: string) => void;
}

interface Payload {
  provider: "anthropic" | "openai-compat";
  model: string;
  apiKey: string;
  baseUrl?: string;
  systemPrompt: string;
  messages: {
    role: "user" | "assistant";
    content: string | ContentBlock[];
  }[];
  maxTokens?: number;
}

/**
 * Opens a streaming POST to /api/chat, parses SSE, dispatches text deltas.
 * Falls back to non-streaming if the server responds with JSON (e.g., 401).
 */
export async function streamChat(
  payload: Payload,
  handlers: ChatStreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  const resp = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, stream: true }),
    signal,
  });

  const contentType = resp.headers.get("content-type") || "";
  if (!resp.ok || !contentType.includes("text/event-stream")) {
    // Server refused to stream; parse JSON error.
    const json = (await resp.json().catch(() => ({}))) as {
      error?: string;
      detail?: string;
      text?: string;
    };
    if (resp.ok && json.text) {
      // Non-streaming success (openai-compat path). Deliver as one chunk.
      handlers.onText(json.text);
      handlers.onDone(null);
      return;
    }
    handlers.onError(json.detail ?? json.error ?? `HTTP ${resp.status}`);
    return;
  }

  const reader = resp.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // SSE frames are separated by double newlines.
      let idx: number;
      while ((idx = buffer.indexOf("\n\n")) !== -1) {
        const frame = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);

        for (const line of frame.split("\n")) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") continue;

          try {
            const obj = JSON.parse(data) as
              | { type: "text"; text: string }
              | { type: "done"; stopReason: string | null }
              | { type: "error"; detail: string };
            if (obj.type === "text") handlers.onText(obj.text);
            else if (obj.type === "done") handlers.onDone(obj.stopReason);
            else if (obj.type === "error") handlers.onError(obj.detail);
          } catch {
            // ignore malformed frames
          }
        }
      }
    }
  } catch (err) {
    handlers.onError(err instanceof Error ? err.message : String(err));
  }
}
