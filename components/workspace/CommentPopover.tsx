"use client";

import * as React from "react";
import { Send, X, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import type { SelectionPayload } from "@/components/workspace/PreviewFrame";

export function CommentPopover({
  selection,
  onSubmit,
  onCancel,
}: {
  selection: SelectionPayload;
  onSubmit: (text: string) => void;
  onCancel: () => void;
}) {
  const [text, setText] = React.useState("");
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  React.useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 30);
  }, []);

  // Anchor near the selected element — bounded to viewport.
  const top = Math.min(
    selection.rect.top + selection.rect.height + 8,
    window.innerHeight - 240
  );
  const left = Math.min(
    Math.max(12, selection.rect.left),
    window.innerWidth - 340
  );

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  };

  return (
    <div
      className="fixed z-50 w-[320px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white shadow-[0_16px_40px_-8px_rgba(0,0,0,0.25)] overflow-hidden"
      style={{ top, left }}
    >
      <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--color-border)] bg-[var(--color-canvas-muted)]">
        <MessageSquare className="h-3.5 w-3.5 text-[var(--color-accent)]" />
        <span className="mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)] flex-1">
          Comment on element
        </span>
        <button
          onClick={onCancel}
          className="p-0.5 rounded-[var(--radius-xs)] hover:bg-black/5 text-[var(--color-ink-muted)]"
          aria-label="Cancel"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      <div className="p-3">
        {selection.textPreview && (
          <div className="text-[11px] text-[var(--color-ink-muted)] mb-2 line-clamp-2 italic">
            &ldquo;{selection.textPreview}&rdquo;
          </div>
        )}
        <code className="mono text-[10px] text-[var(--color-accent-ink)] bg-[var(--color-accent-soft)] px-1.5 py-0.5 rounded block truncate mb-2">
          {selection.selector}
        </code>
        <Textarea
          ref={inputRef}
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              submit();
            } else if (e.key === "Escape") {
              onCancel();
            }
          }}
          placeholder="e.g. make this bold, change to 'Q4 2026', or describe the fix"
        />
        <div className="flex justify-between items-center mt-2">
          <span className="mono text-[10px] text-[var(--color-ink-subtle)]">
            ⌘↵
          </span>
          <Button
            size="sm"
            variant="accent"
            onClick={submit}
            disabled={!text.trim()}
          >
            <Send className="h-3 w-3" />
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}
