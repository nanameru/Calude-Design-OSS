"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * "The deck is being built" — three prism rectangles draw in, shimmer, and
 * breathe. Pure inline SVG + SMIL (no JS animation loop, no external deps),
 * tuned to loop infinitely while generation is in flight.
 *
 * Reads currentColor, so it inherits text color from its parent.
 */
export function DeckBuildingAnimation({
  size = 120,
  className,
  label = "Composing slides",
  hint = "Usually 20–60 seconds",
}: {
  size?: number;
  className?: string;
  label?: string;
  hint?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-4 py-5 flex items-center gap-4",
        className
      )}
    >
      <PrismAnimation size={size} />
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium flex items-center gap-2">
          <span>{label}</span>
          <BreathingDots />
        </div>
        <div className="mono text-[10px] text-[var(--color-ink-muted)] mt-1 uppercase tracking-[0.08em]">
          {hint}
        </div>
      </div>
    </div>
  );
}

function PrismAnimation({ size }: { size: number }) {
  // 3 stacked rectangles, each draws in, fills, then cycles.
  const accent = "var(--color-accent)";
  const dur = "2.4s";

  return (
    <svg
      width={size}
      height={(size * 64) / 120}
      viewBox="0 0 120 64"
      fill="none"
      className="flex-shrink-0"
      aria-hidden
    >
      {/* Back layer (deepest, dimmest) */}
      <rect
        x="12"
        y="30"
        width="66"
        height="28"
        rx="4"
        stroke={accent}
        strokeOpacity="0.35"
        strokeWidth="1.5"
        fill={accent}
        fillOpacity="0.08"
      >
        <animate
          attributeName="fill-opacity"
          values="0.04;0.12;0.04"
          dur={dur}
          begin="0s"
          repeatCount="indefinite"
        />
      </rect>

      {/* Middle layer */}
      <rect
        x="24"
        y="20"
        width="66"
        height="28"
        rx="4"
        stroke={accent}
        strokeOpacity="0.6"
        strokeWidth="1.5"
        fill={accent}
        fillOpacity="0.18"
      >
        <animate
          attributeName="fill-opacity"
          values="0.10;0.28;0.10"
          dur={dur}
          begin="0.3s"
          repeatCount="indefinite"
        />
      </rect>

      {/* Front layer — draws its contents like a slide being authored */}
      <g>
        <rect
          x="36"
          y="10"
          width="66"
          height="28"
          rx="4"
          fill={accent}
          stroke={accent}
          strokeWidth="1.5"
        >
          <animate
            attributeName="fill-opacity"
            values="0.8;1;0.8"
            dur={dur}
            begin="0.6s"
            repeatCount="indefinite"
          />
        </rect>

        {/* Animated content lines on the front slide */}
        <rect x="42" y="16" width="32" height="3" rx="1.5" fill="#fff" fillOpacity="0.95">
          <animate
            attributeName="width"
            values="0;32;32;32;0"
            keyTimes="0;0.25;0.75;0.85;1"
            dur={dur}
            repeatCount="indefinite"
          />
        </rect>
        <rect x="42" y="22" width="46" height="2" rx="1" fill="#fff" fillOpacity="0.7">
          <animate
            attributeName="width"
            values="0;0;46;46;46;0"
            keyTimes="0;0.15;0.4;0.8;0.85;1"
            dur={dur}
            repeatCount="indefinite"
          />
        </rect>
        <rect x="42" y="27" width="24" height="2" rx="1" fill="#fff" fillOpacity="0.5">
          <animate
            attributeName="width"
            values="0;0;0;24;24;24;0"
            keyTimes="0;0.2;0.3;0.55;0.8;0.9;1"
            dur={dur}
            repeatCount="indefinite"
          />
        </rect>
        <rect x="80" y="28" width="10" height="6" rx="1" fill="#fff" fillOpacity="0.9">
          <animate
            attributeName="opacity"
            values="0;0;0;1;1;0"
            keyTimes="0;0.35;0.5;0.6;0.9;1"
            dur={dur}
            repeatCount="indefinite"
          />
        </rect>
      </g>

      {/* Scanning ray — subtle horizontal shimmer */}
      <rect
        x="36"
        y="10"
        width="4"
        height="28"
        fill="#fff"
        fillOpacity="0.25"
      >
        <animate
          attributeName="x"
          values="36;102;36"
          keyTimes="0;0.5;1"
          dur="3s"
          repeatCount="indefinite"
        />
        <animate
          attributeName="fill-opacity"
          values="0;0.25;0;0.25;0"
          keyTimes="0;0.25;0.5;0.75;1"
          dur="3s"
          repeatCount="indefinite"
        />
      </rect>
    </svg>
  );
}

function BreathingDots() {
  return (
    <span className="inline-flex gap-[3px]">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-[4px] h-[4px] rounded-full bg-[var(--color-accent)]"
          style={{
            animation: "deckcraft-dot 1.2s ease-in-out infinite",
            animationDelay: `${i * 0.15}s`,
            opacity: 0.3,
          }}
        />
      ))}
      <style>{`
        @keyframes deckcraft-dot {
          0%, 100% { opacity: 0.3; transform: translateY(0); }
          50%      { opacity: 1;   transform: translateY(-2px); }
        }
      `}</style>
    </span>
  );
}
