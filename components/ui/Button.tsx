"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] text-[13px] font-medium transition-[background,color,border-color,box-shadow] focus-visible:outline-none focus-visible:ring-0 disabled:pointer-events-none select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--color-ink)] text-white hover:bg-black active:translate-y-[0.5px]",
        accent:
          "bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] active:translate-y-[0.5px]",
        highlight:
          "bg-[var(--color-highlight)] text-[var(--color-highlight-ink)] hover:brightness-95 border border-[var(--color-highlight)]",
        secondary:
          "bg-white text-[var(--color-ink)] border border-[var(--color-border-strong)] hover:bg-[var(--color-canvas)]",
        ghost:
          "bg-transparent text-[var(--color-ink)] hover:bg-black/5",
        soft:
          "bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] hover:brightness-[0.97]",
        outline:
          "bg-transparent text-[var(--color-ink)] border border-[var(--color-border-strong)] hover:bg-black/[0.04]",
        destructive:
          "bg-red-600 text-white hover:bg-red-700",
      },
      size: {
        sm: "h-7 px-2.5",
        md: "h-9 px-3.5",
        lg: "h-11 px-5 text-sm",
        icon: "h-8 w-8",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { buttonVariants };
