"use client";

import * as React from "react";
import { Eraser, Send, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function DrawBar({
  onCapture,
  onClear,
  onSubmit,
  onExit,
}: {
  /** Returns the current canvas PNG data URL, or null if empty. */
  onCapture: () => string | null;
  onClear: () => void;
  onSubmit: (args: { imageDataUrl: string; instruction: string }) => void;
  onExit: () => void;
}) {
  const [instruction, setInstruction] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const submit = async () => {
    const trimmed = instruction.trim();
    if (!trimmed || submitting) return;
    const data = onCapture();
    if (!data) return;
    setSubmitting(true);
    onSubmit({ imageDataUrl: data, instruction: trimmed });
    setSubmitting(false);
    setInstruction("");
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(90vw,540px)] rounded-[var(--radius-md)] bg-white border border-[var(--color-border-strong)] shadow-[0_16px_48px_-8px_rgba(0,0,0,0.3)] p-3">
      <div className="flex items-center gap-2 mb-2">
        <span className="chip chip-accent">Draw</span>
        <span className="text-[11px] text-[var(--color-ink-muted)] flex-1">
          Circle what matters. Claude will interpret your markup + your note.
        </span>
        <button
          onClick={onClear}
          className="h-7 px-2 rounded-[var(--radius-xs)] text-[11px] text-[var(--color-ink-muted)] hover:bg-black/5 inline-flex items-center gap-1"
          title="Clear canvas"
        >
          <Eraser className="h-3 w-3" />
          Clear
        </button>
        <button
          onClick={onExit}
          className="p-1 rounded-[var(--radius-xs)] hover:bg-black/5 text-[var(--color-ink-muted)]"
          aria-label="Exit draw mode"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex gap-2">
        <Input
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="e.g. move the circled block to the top-right"
          className="flex-1"
        />
        <Button
          size="md"
          variant="accent"
          onClick={submit}
          disabled={!instruction.trim() || submitting}
        >
          <Send className="h-3 w-3" />
          Send
        </Button>
      </div>
    </div>
  );
}
