"use client";

import * as React from "react";
import Link from "next/link";
import { Settings as SettingsIcon, Sparkles, Github } from "lucide-react";
import { NewProjectSheet } from "@/components/home/NewProjectSheet";
import { Gallery } from "@/components/home/Gallery";
import { Button } from "@/components/ui/Button";
import { BrandMark } from "@/components/ui/Brand";
import { DesignSystemDialog } from "@/components/home/DesignSystemDialog";

export default function HomePage() {
  const [dsOpen, setDsOpen] = React.useState(false);
  return (
    <main className="min-h-screen flex flex-col">
      <TopBar />

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <aside className="lg:w-[380px] lg:max-w-[380px] w-full flex-shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface-sunken)] flex flex-col">
          <div className="p-8 flex-1">
            <Hero />
            <NewProjectSheet />
            <div className="mt-4 flex items-center gap-2 text-[11px] text-[var(--color-ink-muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-highlight)]" />
              All data stays in your browser. No server, no sign-in.
            </div>

            <div className="mt-8 relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-ink)] text-white p-5">
              <div className="absolute inset-0 grid-bg-fine opacity-[0.15]" />
              <div className="relative">
                <div className="chip chip-highlight mb-3">Design System</div>
                <p className="text-[13px] leading-relaxed mb-4 text-white/80">
                  Teach the model your brand — colors, fonts, tone. Every deck
                  you generate will stay on-brand.
                </p>
                <Button
                  variant="highlight"
                  size="sm"
                  onClick={() => setDsOpen(true)}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Set up a system
                </Button>
              </div>
            </div>
          </div>

          <HomeFooter />
        </aside>

        <section className="flex-1 p-8 lg:p-10 xl:p-14 overflow-hidden min-w-0">
          <Gallery />
        </section>
      </div>

      <DesignSystemDialog open={dsOpen} onOpenChange={setDsOpen} />
    </main>
  );
}

function TopBar() {
  return (
    <header className="flex items-center justify-between px-5 lg:px-8 h-12 border-b border-[var(--color-border)] bg-white/80 backdrop-blur-sm sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <BrandMark size={22} className="text-[var(--color-accent)]" />
        <span className="display text-[17px] font-semibold tracking-tight">
          Deckcraft
        </span>
        <span className="chip">OSS · v0.1</span>
      </div>
      <div className="flex items-center gap-3 text-[12px]">
        <a
          href="https://html2pptx.app/docs/ja"
          target="_blank"
          rel="noreferrer"
          className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
        >
          Docs
        </a>
        <a
          href="https://github.com"
          target="_blank"
          rel="noreferrer"
          className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors inline-flex items-center gap-1.5"
        >
          <Github className="h-3.5 w-3.5" />
          Source
        </a>
        <Link
          href="/settings"
          className="p-1.5 rounded-[var(--radius-sm)] hover:bg-black/5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          aria-label="Settings"
        >
          <SettingsIcon className="h-4 w-4" />
        </Link>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-4">
        <span className="chip">01 · Create</span>
        <span className="h-px flex-1 bg-[var(--color-border)]" />
      </div>
      <h1 className="display text-[42px] leading-[0.95] font-semibold tracking-tight mb-3">
        Ship a deck<br />
        in one prompt.
      </h1>
      <p className="text-[13px] text-[var(--color-ink-muted)] leading-relaxed">
        An OSS, self-hosted design studio. Describe it, preview it, and export
        a fully editable <span className="mono text-[11px] px-1 py-0.5 bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] rounded">.pptx</span>{" "}
        via <a className="underline underline-offset-2 decoration-[var(--color-ink-subtle)] hover:decoration-[var(--color-ink)]" href="https://html2pptx.app" target="_blank" rel="noreferrer">html2pptx.app</a>.
      </p>
    </div>
  );
}

function HomeFooter() {
  return (
    <footer className="px-8 py-4 border-t border-[var(--color-border)] flex items-center justify-between text-[11px] text-[var(--color-ink-muted)]">
      <span className="mono">MIT · BYOK · IndexedDB</span>
      <Link href="/settings" className="hover:text-[var(--color-ink)]">
        Settings →
      </Link>
    </footer>
  );
}
