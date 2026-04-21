"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { db, type ProjectType } from "@/lib/db";
import { uid } from "@/lib/utils";

export function NewProjectSheet() {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white overflow-hidden">
      <div className="flex items-center gap-2 border-b border-[var(--color-border)] px-4 py-2.5">
        <span className="text-[12px] font-medium text-[var(--color-ink)]">
          Slide deck
        </span>
        <span className="h-3 w-px bg-[var(--color-border)]" />
        <span className="mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)]">
          HTML → editable PPTX
        </span>
      </div>

      <div className="p-5">
        <ProjectForm type="slide-deck" />
      </div>
    </div>
  );
}

function ProjectForm({ type }: { type: ProjectType }) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  const create = async () => {
    if (!name.trim() || creating) return;
    setCreating(true);
    const id = uid();
    const now = new Date().toISOString();
    await db().projects.add({
      id,
      name: name.trim(),
      type,
      fidelity: "high-fidelity",
      createdAt: now,
      updatedAt: now,
    });
    router.push(`/project/${id}`);
  };

  return (
    <div>
      <label className="block mb-4">
        <span className="mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)] mb-1.5 inline-block">
          Project name
        </span>
        <Input
          placeholder="Q4 board review"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && create()}
          autoFocus
        />
      </label>

      <Button
        variant={name.trim() ? "accent" : "soft"}
        size="md"
        className="w-full"
        onClick={create}
        disabled={!name.trim() || creating}
      >
        {creating ? "Creating…" : "Create project"}
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
