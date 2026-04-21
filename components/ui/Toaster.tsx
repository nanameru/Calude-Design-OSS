"use client";

import * as React from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { X } from "lucide-react";

type Toast = {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "error" | "success";
};

type ToastContextValue = {
  toast: (t: Omit<Toast, "id">) => void;
};

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within <Toaster />");
  return ctx;
}

export function Toaster() {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const toast = React.useCallback((t: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { ...t, id }]);
  }, []);

  const remove = (id: string) =>
    setToasts((prev) => prev.filter((t) => t.id !== id));

  // Expose imperative global (rare but useful for non-hook contexts).
  React.useEffect(() => {
    (window as unknown as { __toast?: typeof toast }).__toast = toast;
  }, [toast]);

  return (
    <ToastContext.Provider value={{ toast }}>
      <ToastPrimitive.Provider swipeDirection="right" duration={5000}>
        {toasts.map((t) => (
          <ToastPrimitive.Root
            key={t.id}
            onOpenChange={(open) => !open && remove(t.id)}
            className="bg-white border border-[var(--color-border)] rounded-[var(--radius-md)] shadow-lg p-4 pr-10 flex flex-col gap-1 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-80"
          >
            <ToastPrimitive.Title
              className={
                t.variant === "error"
                  ? "text-sm font-semibold text-red-600"
                  : "text-sm font-semibold"
              }
            >
              {t.title}
            </ToastPrimitive.Title>
            {t.description && (
              <ToastPrimitive.Description className="text-xs text-[var(--color-ink-muted)]">
                {t.description}
              </ToastPrimitive.Description>
            )}
            <ToastPrimitive.Close className="absolute right-2 top-2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
              <X className="h-4 w-4" />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed bottom-0 right-0 z-[100] flex max-h-screen w-full max-w-sm flex-col gap-2 p-4 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}

export function toast(t: Omit<Toast, "id">) {
  (window as unknown as { __toast?: (t: Omit<Toast, "id">) => void }).__toast?.(
    t
  );
}
