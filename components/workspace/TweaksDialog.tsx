"use client";

import * as React from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/Dialog";
import { Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const PRESETS = [
  "Tighten copy · cut filler, keep layout",
  "Make headings bigger, bolder (+25% / 700)",
  "Switch to a dark navy background, light text",
  "Strip all color except the accent — grayscale everything else",
  "Add a final summary slide recapping the 3 key points",
  "Fix any text overflow at 1600×900",
  "More whitespace, less noise",
  "Align to a strict 12-column grid",
] as const;

export function TweaksDialog({
  open,
  onOpenChange,
  onApply,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onApply: (prompt: string) => void;
}) {
  const [value, setValue] = React.useState("");
  const inputRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    if (open) {
      setValue("");
      // Focus the input shortly after mount so autofocus works reliably with Radix Dialog
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onApply(trimmed);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <span className="chip mb-2">Tweaks</span>
          <DialogTitle className="display text-[22px] font-semibold tracking-tight">
            Refine your deck
          </DialogTitle>
          <DialogDescription>
            Write what you want changed — Claude will iterate on the current
            deck. Vague is fine.
          </DialogDescription>
        </DialogHeader>

        <Textarea
          ref={inputRef}
          rows={4}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={"e.g. \u201cmake it feel more editorial\u201d, \u201cswap the accent to emerald green\u201d, \u201cadd a KPI slide with 3 metrics\u201d"}
          className="mb-3"
        />

        <div className="mb-4">
          <div className="mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)] mb-2">
            Quick presets
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => setValue(p)}
                className="text-[11px] px-2 py-1 rounded-full border border-[var(--color-border-strong)] bg-white text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-canvas)] transition-colors"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-between items-center">
          <span className="mono text-[10px] text-[var(--color-ink-subtle)]">
            ⌘↵ to apply
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              variant="accent"
              onClick={submit}
              disabled={!value.trim()}
            >
              <Sparkles className="h-3 w-3" />
              Apply tweak
              <ArrowRight className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
