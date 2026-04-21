"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Shield } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { BrandMark } from "@/components/ui/Brand";
import { toast } from "@/components/ui/Toaster";
import { getSettings, saveSettings, type Settings } from "@/lib/db";

export default function SettingsPage() {
  const [settings, setSettings] = React.useState<Settings | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [revealed, setRevealed] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    getSettings().then(setSettings);
  }, []);

  if (!settings) {
    return (
      <main className="min-h-screen grid place-items-center text-[13px] text-[var(--color-ink-muted)]">
        Loading…
      </main>
    );
  }

  const onSave = async () => {
    setSaving(true);
    await saveSettings(settings);
    setSaving(false);
    toast({ title: "Settings saved" });
  };

  const toggleReveal = (key: string) =>
    setRevealed((r) => ({ ...r, [key]: !r[key] }));

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setSettings({ ...settings, [key]: value });

  return (
    <main className="min-h-screen">
      <header className="flex items-center gap-3 px-6 h-12 border-b border-[var(--color-border)] bg-white sticky top-0 z-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[12px] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Home
        </Link>
        <div className="h-4 w-px bg-[var(--color-border)]" />
        <BrandMark size={18} className="text-[var(--color-accent)]" />
        <span className="display text-[15px] font-semibold">Settings</span>
      </header>

      <div className="max-w-2xl mx-auto px-6 py-10">
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-3">
            <span className="chip">Privacy</span>
            <span className="h-px flex-1 bg-[var(--color-border)]" />
          </div>
          <h1 className="display text-[32px] font-semibold tracking-tight mb-2 leading-tight">
            Bring your own keys.
          </h1>
          <p className="text-[13px] text-[var(--color-ink-muted)] leading-relaxed flex items-start gap-2">
            <Shield className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
            <span>
              Keys are stored in your browser (IndexedDB) and forwarded directly
              to the respective APIs through this app's proxy. Nothing is
              persisted server-side.
            </span>
          </p>
        </div>

        <Section
          number="01"
          title="LLM provider"
          description="Claude by default. Any OpenAI-compatible endpoint (OpenRouter, Together, vLLM, local llama.cpp) works too."
        >
          <div className="inline-flex items-center p-1 rounded-[var(--radius-sm)] bg-[var(--color-canvas-muted)] border border-[var(--color-border)] mb-4">
            {(["anthropic", "openai-compat"] as const).map((p) => (
              <button
                key={p}
                onClick={() => update("provider", p)}
                className={`px-3 h-7 rounded-[calc(var(--radius-sm)-2px)] text-[12px] font-medium transition-colors ${
                  settings.provider === p
                    ? "bg-white text-[var(--color-ink)] shadow-sm"
                    : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                {p === "anthropic" ? "Anthropic" : "OpenAI-compatible"}
              </button>
            ))}
          </div>

          {settings.provider === "anthropic" ? (
            <>
              <Field label="Anthropic API key" mono>
                <SecretInput
                  value={settings.anthropicKey}
                  revealed={revealed.anthropic}
                  onToggle={() => toggleReveal("anthropic")}
                  onChange={(v) => update("anthropicKey", v)}
                  placeholder="sk-ant-…"
                />
                <Hint>
                  Create at{" "}
                  <a
                    className="underline underline-offset-2"
                    href="https://console.anthropic.com/settings/keys"
                    target="_blank"
                    rel="noreferrer"
                  >
                    console.anthropic.com
                  </a>
                </Hint>
              </Field>
              <Field label="Model" mono>
                <Input
                  value={settings.anthropicModel}
                  onChange={(e) => update("anthropicModel", e.target.value)}
                  placeholder="claude-opus-4-7"
                />
                <Hint>
                  <code className="mono text-[10px]">claude-opus-4-7</code>{" "}
                  for quality ·{" "}
                  <code className="mono text-[10px]">claude-sonnet-4-6</code>{" "}
                  for speed
                </Hint>
              </Field>
            </>
          ) : (
            <>
              <Field label="Base URL" mono>
                <Input
                  value={settings.openaiBaseUrl}
                  onChange={(e) => update("openaiBaseUrl", e.target.value)}
                  placeholder="https://api.openai.com/v1"
                />
              </Field>
              <Field label="API key" mono>
                <SecretInput
                  value={settings.openaiKey}
                  revealed={revealed.openai}
                  onToggle={() => toggleReveal("openai")}
                  onChange={(v) => update("openaiKey", v)}
                  placeholder="sk-…"
                />
              </Field>
              <Field label="Model" mono>
                <Input
                  value={settings.openaiModel}
                  onChange={(e) => update("openaiModel", e.target.value)}
                  placeholder="gpt-4o"
                />
              </Field>
            </>
          )}
        </Section>

        <Section
          number="02"
          title="html2pptx.app"
          description="Converts your generated HTML into a fully editable .pptx — native shapes, not screenshots."
        >
          <Field label="html2pptx.app API key" mono>
            <SecretInput
              value={settings.html2pptxKey}
              revealed={revealed.html2pptx}
              onToggle={() => toggleReveal("html2pptx")}
              onChange={(v) => update("html2pptxKey", v)}
              placeholder="sk_live_…"
            />
            <Hint>
              Get a key at{" "}
              <a
                className="underline underline-offset-2"
                href="https://html2pptx.app"
                target="_blank"
                rel="noreferrer"
              >
                html2pptx.app
              </a>{" "}
              — Free Preview tier works.
            </Hint>
          </Field>
          <Field label="Base URL (advanced)" mono>
            <Input
              value={settings.html2pptxBaseUrl}
              onChange={(e) => update("html2pptxBaseUrl", e.target.value)}
              placeholder="https://html2pptx.app"
            />
          </Field>
        </Section>

        <div className="sticky bottom-4 flex justify-end">
          <Button variant="accent" size="lg" onClick={onSave} disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </div>
    </main>
  );
}

function Section({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white border border-[var(--color-border)] rounded-[var(--radius-md)] p-6 mb-6">
      <div className="flex items-center gap-2 mb-1">
        <span className="chip">{number}</span>
        <h2 className="display text-[20px] font-semibold tracking-tight">
          {title}
        </h2>
      </div>
      <p className="text-[12px] text-[var(--color-ink-muted)] mb-5 leading-relaxed">
        {description}
      </p>
      {children}
    </section>
  );
}

function Field({
  label,
  mono,
  children,
}: {
  label: string;
  mono?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block mb-4 last:mb-0">
      <span
        className={`${
          mono ? "mono" : ""
        } text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)] mb-1.5 inline-block`}
      >
        {label}
      </span>
      {children}
    </label>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] text-[var(--color-ink-muted)] mt-1 inline-block">
      {children}
    </span>
  );
}

function SecretInput({
  value,
  revealed,
  onToggle,
  onChange,
  placeholder,
}: {
  value: string;
  revealed: boolean;
  onToggle: () => void;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <Input
        type={revealed ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pr-9 mono text-[12px]"
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded-[var(--radius-xs)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-black/5"
        aria-label={revealed ? "Hide" : "Show"}
      >
        {revealed ? (
          <EyeOff className="h-3.5 w-3.5" />
        ) : (
          <Eye className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}
