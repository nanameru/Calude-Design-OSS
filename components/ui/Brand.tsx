"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Deckcraft brand mark — a stack of three offset slide rectangles forming a
 * subtle prism. Built with current-color so it adapts to the text color of
 * its parent.
 */
export function BrandMark({
  size = 28,
  className,
  ...props
}: React.SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("block", className)}
      aria-hidden
      {...props}
    >
      <rect
        x="3"
        y="11"
        width="22"
        height="14"
        rx="2"
        fill="currentColor"
        opacity="0.18"
      />
      <rect
        x="6"
        y="8"
        width="22"
        height="14"
        rx="2"
        fill="currentColor"
        opacity="0.45"
      />
      <rect
        x="9"
        y="5"
        width="20"
        height="13"
        rx="2"
        fill="currentColor"
      />
    </svg>
  );
}

export function BrandWordmark({
  className,
}: {
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <BrandMark size={22} className="text-[var(--color-accent)]" />
      <div className="leading-none">
        <div className="display text-[20px] font-semibold tracking-tight">
          Deckcraft
        </div>
      </div>
    </div>
  );
}
