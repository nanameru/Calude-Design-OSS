"use client";

import * as React from "react";
import {
  Sliders,
  MessageSquare,
  Pencil,
  PencilLine,
  ZoomIn,
  ZoomOut,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { PreviewMode } from "@/components/workspace/PreviewFrame";

export function Toolbar({
  zoom,
  onZoom,
  mode,
  onModeChange,
  onTweak,
  onPresent,
  disabled,
  shareSlot,
}: {
  zoom: number;
  onZoom: (z: number) => void;
  mode: PreviewMode;
  onModeChange: (m: PreviewMode) => void;
  onTweak: () => void;
  onPresent: () => void;
  disabled: boolean;
  shareSlot?: React.ReactNode;
}) {
  const zoomLabel = `${Math.round(zoom * 100)}%`;

  const modeBtn = (
    target: PreviewMode,
    label: string,
    Icon: React.ComponentType<{ className?: string }>
  ) => {
    const active = mode === target;
    return (
      <button
        onClick={() => onModeChange(active ? "view" : target)}
        disabled={disabled}
        className={`h-7 px-2 rounded-[var(--radius-xs)] text-[12px] inline-flex items-center gap-1.5 disabled:opacity-40 disabled:hover:bg-transparent transition-colors ${
          active
            ? "bg-[var(--color-accent)] text-white hover:brightness-105"
            : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-black/[0.04]"
        }`}
      >
        <Icon className="h-3.5 w-3.5" />
        {label}
      </button>
    );
  };

  return (
    <div className="flex items-center gap-0.5 px-3 h-10 border-b border-[var(--color-border)] bg-white flex-shrink-0">
      <button
        onClick={onTweak}
        disabled={disabled}
        className="h-7 px-2 rounded-[var(--radius-xs)] text-[12px] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-black/[0.04] inline-flex items-center gap-1.5 disabled:opacity-40 disabled:hover:bg-transparent"
      >
        <Sliders className="h-3.5 w-3.5" />
        Tweaks
      </button>
      {modeBtn("comment", "Comment", MessageSquare)}
      {modeBtn("edit", "Edit", Pencil)}
      {modeBtn("draw", "Draw", PencilLine)}

      <div className="mx-2 h-4 w-px bg-[var(--color-border)]" />

      <button
        onClick={() => onZoom(Math.max(0.5, zoom - 0.1))}
        className="p-1 rounded-[var(--radius-xs)] hover:bg-black/[0.04] text-[var(--color-ink-muted)] disabled:opacity-40"
        aria-label="Zoom out"
        disabled={disabled}
      >
        <ZoomOut className="h-3.5 w-3.5" />
      </button>
      <span className="mono text-[10px] text-[var(--color-ink-muted)] w-10 text-center tabular">
        {zoomLabel}
      </span>
      <button
        onClick={() => onZoom(Math.min(1.5, zoom + 0.1))}
        className="p-1 rounded-[var(--radius-xs)] hover:bg-black/[0.04] text-[var(--color-ink-muted)] disabled:opacity-40"
        aria-label="Zoom in"
        disabled={disabled}
      >
        <ZoomIn className="h-3.5 w-3.5" />
      </button>

      <div className="ml-auto flex items-center gap-2">
        {shareSlot}
        <Button
          size="sm"
          variant="accent"
          onClick={onPresent}
          disabled={disabled}
        >
          <Play className="h-3 w-3 fill-current" />
          Present
        </Button>
      </div>
    </div>
  );
}
