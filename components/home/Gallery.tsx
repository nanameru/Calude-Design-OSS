"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Trash2, ArrowUpRight, Clock } from "lucide-react";
import { db, type Project } from "@/lib/db";
import { EXAMPLES } from "@/lib/examples";
import { formatRelativeTime, uid } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { DesignSystemDialog } from "@/components/home/DesignSystemDialog";

type GalleryTab = "recent" | "your" | "examples" | "design-systems";

const TABS: { id: GalleryTab; label: string }[] = [
  { id: "recent", label: "Recent" },
  { id: "your", label: "Your designs" },
  { id: "examples", label: "Examples" },
  { id: "design-systems", label: "Design systems" },
];

export function Gallery() {
  const [tab, setTab] = React.useState<GalleryTab>("recent");
  const [q, setQ] = React.useState("");
  const projects = useLiveQuery(
    () =>
      db()
        .projects.orderBy("updatedAt")
        .reverse()
        .toArray(),
    [],
    []
  );
  const filtered = React.useMemo(() => {
    if (!projects) return [];
    if (!q.trim()) return projects;
    const needle = q.toLowerCase();
    return projects.filter((p) => p.name.toLowerCase().includes(needle));
  }, [projects, q]);

  return (
    <section className="flex flex-col h-full">
      <div className="flex items-center gap-2 mb-2">
        <span className="chip">02 · Browse</span>
        <span className="h-px flex-1 bg-[var(--color-border)]" />
      </div>
      <h2 className="display text-[28px] font-semibold tracking-tight mb-6">
        Your library
      </h2>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="inline-flex items-center p-1 rounded-[var(--radius-sm)] bg-[var(--color-canvas-muted)] border border-[var(--color-border)]">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 h-7 rounded-[calc(var(--radius-sm)-2px)] text-[12px] font-medium transition-colors ${
                tab === t.id
                  ? "bg-white text-[var(--color-ink)] shadow-sm"
                  : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="ml-auto max-w-[260px] w-full">
          <Input
            placeholder="Search projects…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto scrollbar-thin pr-1 pb-8">
        {tab === "recent" && <ProjectGrid projects={filtered.slice(0, 12)} />}
        {tab === "your" && <ProjectGrid projects={filtered} />}
        {tab === "examples" && <ExamplesGrid />}
        {tab === "design-systems" && <DesignSystemsPanel />}
      </div>
    </section>
  );
}

function ProjectGrid({ projects }: { projects: Project[] }) {
  if (!projects.length) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-sunken)] p-12 text-center">
        <p className="text-[13px] text-[var(--color-ink-muted)]">
          No projects yet. Create one on the left to begin.
        </p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {projects.map((p) => (
        <ProjectCard key={p.id} project={p} />
      ))}
    </div>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const router = useRouter();
  const onDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Delete "${project.name}"? This cannot be undone.`)) return;
    await db().projects.delete(project.id);
    await db().messages.where({ projectId: project.id }).delete();
  };
  return (
    <button
      onClick={() => router.push(`/project/${project.id}`)}
      className="group text-left bg-white border border-[var(--color-border)] rounded-[var(--radius-md)] overflow-hidden hover:border-[var(--color-ink-subtle)] hover:shadow-[0_4px_16px_-8px_rgba(0,0,0,0.1)] transition-all"
    >
      <div className="relative aspect-[16/10] bg-[var(--color-canvas)] border-b border-[var(--color-border)] grid-bg-fine">
        {project.thumbnail ? (
          <img
            src={project.thumbnail}
            alt={project.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <MiniDeck />
          </div>
        )}
        <span
          role="button"
          tabIndex={0}
          onClick={onDelete}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ")
              onDelete(e as unknown as React.MouseEvent);
          }}
          className="absolute top-2 right-2 p-1.5 rounded-[var(--radius-sm)] bg-white/90 backdrop-blur-sm opacity-0 group-hover:opacity-100 hover:bg-white transition-opacity border border-[var(--color-border)]"
          aria-label="Delete project"
        >
          <Trash2 className="h-3 w-3 text-[var(--color-ink-muted)]" />
        </span>
      </div>
      <div className="p-3.5 flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="font-medium text-[13px] truncate leading-tight">
            {project.name}
          </div>
          <div className="text-[11px] text-[var(--color-ink-muted)] mt-1 flex items-center gap-1.5">
            <span className="chip py-[2px] px-1.5 text-[9px]">
              {project.type === "prototype" ? "Prototype" : "Deck"}
            </span>
            <Clock className="h-3 w-3" />
            {formatRelativeTime(project.updatedAt)}
          </div>
        </div>
        <ArrowUpRight className="h-3.5 w-3.5 text-[var(--color-ink-subtle)] group-hover:text-[var(--color-ink)] transition-colors mt-1" />
      </div>
    </button>
  );
}

function MiniDeck() {
  return (
    <div className="relative w-20 h-14">
      <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-sm bg-white/50 border border-[var(--color-border)]" />
      <div className="absolute inset-0 rounded-sm bg-white border border-[var(--color-border-strong)] p-1.5 flex flex-col gap-1">
        <div className="h-1 bg-[var(--color-ink)] rounded-sm w-2/3" />
        <div className="h-0.5 bg-neutral-200 rounded-sm w-full" />
        <div className="h-0.5 bg-neutral-200 rounded-sm w-3/4" />
        <div className="mt-auto h-1.5 w-4 bg-[var(--color-accent)] rounded-sm" />
      </div>
    </div>
  );
}

function ExamplesGrid() {
  const router = useRouter();
  const usePrompt = async (prompt: string, title: string) => {
    const id = uid();
    const now = new Date().toISOString();
    await db().projects.add({
      id,
      name: title,
      type: "slide-deck",
      fidelity: "high-fidelity",
      createdAt: now,
      updatedAt: now,
    });
    await db().messages.add({
      id: uid(),
      projectId: id,
      role: "user",
      text: prompt,
      createdAt: now,
    });
    router.push(`/project/${id}?autorun=1`);
  };
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {EXAMPLES.map((ex, i) => (
        <div
          key={ex.id}
          className="group relative bg-white border border-[var(--color-border)] rounded-[var(--radius-md)] p-5 hover:border-[var(--color-ink-subtle)] transition-colors"
        >
          <div className="flex items-start justify-between mb-3">
            <span className="chip">
              {String(i + 1).padStart(2, "0")}
            </span>
          </div>
          <h3 className="display text-[20px] font-semibold tracking-tight mb-1.5 leading-tight">
            {ex.title}
          </h3>
          <p className="text-[12px] text-[var(--color-ink-muted)] leading-relaxed mb-3">
            {ex.description}
          </p>
          <div className="mono text-[11px] leading-relaxed bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-[var(--radius-sm)] p-2.5 mb-4 max-h-20 overflow-auto scrollbar-thin text-[var(--color-ink-muted)]">
            {ex.prompt}
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => usePrompt(ex.prompt, ex.title)}
          >
            Use this prompt
            <ArrowUpRight className="h-3 w-3" />
          </Button>
        </div>
      ))}
    </div>
  );
}

function DesignSystemsPanel() {
  const systems = useLiveQuery(
    () => db().designSystems.orderBy("createdAt").toArray(),
    [],
    []
  );
  const [dialogOpen, setDialogOpen] = React.useState(false);
  return (
    <div>
      <div className="bg-white border border-[var(--color-border)] rounded-[var(--radius-md)] p-5 mb-6 flex items-center gap-4">
        <div className="flex-1">
          <div className="font-medium text-[13px]">Create new design system</div>
          <div className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
            Teach the LLM your brand colors, fonts, and tone.
          </div>
        </div>
        <Button size="sm" variant="accent" onClick={() => setDialogOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Create
        </Button>
      </div>

      {systems && systems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {systems.map((ds) => (
            <div
              key={ds.id}
              className="bg-white border border-[var(--color-border)] rounded-[var(--radius-md)] p-4 flex items-center gap-3"
            >
              <div
                className="w-10 h-10 rounded-[var(--radius-sm)] flex-shrink-0 border border-black/10"
                style={{
                  background: `linear-gradient(135deg, ${ds.colors.primary}, ${ds.colors.accent})`,
                }}
              />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-[13px] truncate">
                  {ds.name}
                </div>
                <div className="mono text-[10px] text-[var(--color-ink-muted)] truncate">
                  {ds.fontSans.split(",")[0].replace(/['"]/g, "")}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-sunken)] p-8 text-center">
          <p className="text-[12px] text-[var(--color-ink-muted)]">
            No design systems yet.
          </p>
        </div>
      )}

      <DesignSystemDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
