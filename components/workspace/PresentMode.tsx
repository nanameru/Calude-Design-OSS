"use client";

import * as React from "react";
import { X, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { splitDeckIntoSlides, buildSlideDocument } from "@/lib/present";

export function PresentMode({
  deckHtml,
  onClose,
}: {
  deckHtml: string;
  onClose: () => void;
}) {
  const { globalStyle, slides } = React.useMemo(
    () => splitDeckIntoSlides(deckHtml),
    [deckHtml]
  );
  const [index, setIndex] = React.useState(0);
  const total = slides.length;

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" || e.key === " ")
        setIndex((i) => Math.min(total - 1, i + 1));
      else if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
      else if (e.key === "r" || e.key === "R") setIndex(0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [total, onClose]);

  if (total === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0c0c0c] text-white grid place-items-center">
        <div className="text-center">
          <p className="text-[14px] mb-4">No slides to present.</p>
          <button
            onClick={onClose}
            className="text-[12px] underline opacity-80"
          >
            Exit
          </button>
        </div>
      </div>
    );
  }

  const slideDoc = buildSlideDocument(slides[index], globalStyle);

  return (
    <div className="fixed inset-0 z-50 bg-[#0c0c0c] flex flex-col">
      <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between text-white/80 text-[11px]">
        <div className="mono flex items-center gap-3">
          <span className="px-2 py-1 bg-white/10 rounded tabular">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-[var(--radius-sm)] bg-white/10 hover:bg-white/20"
          aria-label="Close present mode"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 grid place-items-center overflow-hidden">
        <div
          className="relative bg-[#0c0c0c] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]"
          style={{
            width: "min(100vw, calc(100vh * 16 / 9))",
            height: "min(100vh, calc(100vw * 9 / 16))",
          }}
        >
          <iframe
            key={index}
            srcDoc={slideDoc}
            sandbox="allow-same-origin"
            title={`Slide ${index + 1}`}
            className="w-full h-full"
            style={{ border: "none" }}
          />
        </div>
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 text-white/70 text-[11px]">
        <button
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="p-2 rounded-[var(--radius-sm)] hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent"
          aria-label="Previous slide"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={() => setIndex(0)}
          className="p-2 rounded-[var(--radius-sm)] hover:bg-white/10"
          aria-label="Reset"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
          disabled={index === total - 1}
          className="p-2 rounded-[var(--radius-sm)] hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent"
          aria-label="Next slide"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <span className="ml-3 mono flex items-center gap-1.5 opacity-60">
          <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-[10px]">←→</kbd>
          <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-[10px]">R</kbd>
          <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-[10px]">Esc</kbd>
        </span>
      </div>
    </div>
  );
}
