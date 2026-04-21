"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Cpu } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSettings, saveSettings, type Provider } from "@/lib/db";
import { modelsForProvider } from "@/lib/llm/models";

/**
 * Shows the currently selected provider + model as a small chip. Click to
 * swap. Writes through to Dexie settings so the change persists.
 */
export function ModelPicker({ className }: { className?: string }) {
  const [provider, setProvider] = React.useState<Provider>("anthropic");
  const [modelId, setModelId] = React.useState<string>("");
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    getSettings().then((s) => {
      setProvider(s.provider);
      setModelId(
        s.provider === "anthropic" ? s.anthropicModel : s.openaiModel
      );
      setReady(true);
    });
  }, []);

  const models = modelsForProvider(provider);
  const current = models.find((m) => m.id === modelId) ?? models[0];

  const pick = async (id: string) => {
    setModelId(id);
    await saveSettings(
      provider === "anthropic"
        ? { anthropicModel: id }
        : { openaiModel: id }
    );
  };

  const flipProvider = async () => {
    const next: Provider =
      provider === "anthropic" ? "openai-compat" : "anthropic";
    const nextModels = modelsForProvider(next);
    const firstId = nextModels[0]?.id ?? "";
    setProvider(next);
    setModelId(firstId);
    await saveSettings({
      provider: next,
      ...(next === "anthropic"
        ? { anthropicModel: firstId }
        : { openaiModel: firstId }),
    });
  };

  if (!ready) return null;

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          className={cn(
            "inline-flex items-center gap-1.5 h-6 px-2 rounded-[var(--radius-xs)] text-[11px] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-black/5 transition-colors",
            className
          )}
          aria-label="Change model"
        >
          <Cpu className="h-3 w-3" />
          <span className="mono">{current?.label ?? "Model"}</span>
          <ChevronDown className="h-3 w-3" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="start"
          sideOffset={6}
          className="z-50 w-[260px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white shadow-[0_12px_36px_-8px_rgba(0,0,0,0.2)] p-2"
        >
          <div className="flex items-center gap-1 mb-2 p-1 rounded-[var(--radius-sm)] bg-[var(--color-canvas-muted)]">
            <button
              onClick={() => provider !== "anthropic" && flipProvider()}
              className={`flex-1 h-6 text-[11px] font-medium rounded-[calc(var(--radius-sm)-2px)] transition-colors ${
                provider === "anthropic"
                  ? "bg-white text-[var(--color-ink)] shadow-sm"
                  : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              Anthropic
            </button>
            <button
              onClick={() => provider !== "openai-compat" && flipProvider()}
              className={`flex-1 h-6 text-[11px] font-medium rounded-[calc(var(--radius-sm)-2px)] transition-colors ${
                provider === "openai-compat"
                  ? "bg-white text-[var(--color-ink)] shadow-sm"
                  : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              OpenAI-compat
            </button>
          </div>
          <div className="space-y-0.5">
            {models.map((m) => (
              <button
                key={m.id}
                onClick={() => pick(m.id)}
                className={`w-full text-left px-2 py-1.5 rounded-[var(--radius-xs)] hover:bg-[var(--color-canvas)] flex items-center gap-2 ${
                  m.id === modelId ? "bg-[var(--color-accent-soft)]" : ""
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-medium leading-tight">
                    {m.label}
                  </div>
                  <div className="text-[10px] text-[var(--color-ink-muted)]">
                    {m.tagline}
                  </div>
                </div>
                {m.id === modelId && (
                  <Check className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                )}
              </button>
            ))}
          </div>
          <div className="mt-2 pt-2 border-t border-[var(--color-border)] text-[10px] text-[var(--color-ink-muted)] px-1">
            Configured in{" "}
            <a href="/settings" className="underline">
              Settings
            </a>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
