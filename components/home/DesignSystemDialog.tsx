"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/Dialog";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toaster";
import { db } from "@/lib/db";
import { uid } from "@/lib/utils";

export function DesignSystemDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [name, setName] = React.useState("");
  const [primary, setPrimary] = React.useState("#1a1a2e");
  const [accent, setAccent] = React.useState("#3d3afa");
  const [background, setBackground] = React.useState("#f6f6f3");
  const [text, setText] = React.useState("#0c0c0c");
  const [fontSans, setFontSans] = React.useState(
    '"Inter", "Noto Sans JP", system-ui, sans-serif'
  );
  const [fontSerif, setFontSerif] = React.useState(
    '"Fraunces", "Noto Serif JP", Georgia, serif'
  );
  const [logoUrl, setLogoUrl] = React.useState("");
  const [tone, setTone] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const onSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await db().designSystems.add({
      id: uid(),
      name: name.trim(),
      colors: { primary, accent, background, text },
      fontSans,
      fontSerif,
      logoUrl: logoUrl.trim() || undefined,
      tone: tone.trim() || undefined,
      createdAt: new Date().toISOString(),
    });
    setSaving(false);
    toast({ title: "Design system saved" });
    setName("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <span className="chip self-start mb-2">Design System</span>
          <DialogTitle className="display text-[22px] font-semibold tracking-tight">
            New design system
          </DialogTitle>
          <DialogDescription>
            Colors, fonts, and tone get injected into every generation.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 max-h-[60vh] overflow-auto pr-2 scrollbar-thin">
          <Row label="Name">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Atlantis Pizza Corp"
            />
          </Row>

          <div className="grid grid-cols-2 gap-3">
            <ColorField label="Primary" value={primary} onChange={setPrimary} />
            <ColorField label="Accent" value={accent} onChange={setAccent} />
            <ColorField
              label="Background"
              value={background}
              onChange={setBackground}
            />
            <ColorField label="Text" value={text} onChange={setText} />
          </div>

          <Row label="Sans font-family">
            <Input
              value={fontSans}
              onChange={(e) => setFontSans(e.target.value)}
              className="mono text-[12px]"
            />
          </Row>
          <Row label="Serif font-family">
            <Input
              value={fontSerif}
              onChange={(e) => setFontSerif(e.target.value)}
              className="mono text-[12px]"
            />
          </Row>

          <Row label="Logo URL (optional, https://…)">
            <Input
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://acme.com/logo.svg"
            />
          </Row>

          <Row label="Tone of voice (optional)">
            <Textarea
              rows={3}
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              placeholder="Authoritative yet approachable. Concise. Avoid jargon."
            />
          </Row>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="accent"
            onClick={onSave}
            disabled={!name.trim() || saving}
          >
            {saving ? "Saving…" : "Save system"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)] mb-1.5 inline-block">
        {label}
      </span>
      {children}
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)] mb-1.5 inline-block">
        {label}
      </span>
      <div className="flex gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-white cursor-pointer p-0.5"
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="mono text-[12px]"
        />
      </div>
    </label>
  );
}
