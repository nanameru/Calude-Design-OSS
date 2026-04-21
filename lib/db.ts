"use client";

import Dexie, { type EntityTable } from "dexie";

export type Provider = "anthropic" | "openai-compat";

export type ProjectType = "prototype" | "slide-deck";
export type FidelityType = "wireframe" | "high-fidelity";

export interface Project {
  id: string;
  name: string;
  type: ProjectType;
  fidelity: FidelityType;
  designSystemId?: string;
  speakerNotes?: boolean;
  createdAt: string;
  updatedAt: string;
  thumbnail?: string;
}

export type Role = "user" | "assistant";

export interface Message {
  id: string;
  projectId: string;
  role: Role;
  text: string;
  html?: string;
  /** If present, the assistant failed to generate this turn. */
  error?: string;
  /** Data URLs for attachments, user role only. `data` includes the full data: prefix. */
  attachments?: {
    kind: "image" | "pdf";
    name: string;
    /** media type, e.g. "image/png", "application/pdf" */
    mediaType: string;
    /** Full data: URL (for previewing and re-sending) */
    data: string;
  }[];
  createdAt: string;
}

export interface DesignSystem {
  id: string;
  name: string;
  colors: {
    primary: string;
    accent: string;
    background: string;
    text: string;
  };
  fontSans: string;
  fontSerif: string;
  logoUrl?: string;
  tone?: string;
  createdAt: string;
}

export interface Settings {
  id: "singleton";
  provider: Provider;
  anthropicKey: string;
  anthropicModel: string;
  openaiBaseUrl: string;
  openaiKey: string;
  openaiModel: string;
  html2pptxKey: string;
  html2pptxBaseUrl: string;
}

export const DEFAULT_SETTINGS: Settings = {
  id: "singleton",
  provider: "anthropic",
  anthropicKey: "",
  anthropicModel: "claude-opus-4-7",
  openaiBaseUrl: "https://api.openai.com/v1",
  openaiKey: "",
  openaiModel: "gpt-4o",
  html2pptxKey: "",
  html2pptxBaseUrl: "https://html2pptx.app",
};

class DesignDB extends Dexie {
  projects!: EntityTable<Project, "id">;
  messages!: EntityTable<Message, "id">;
  designSystems!: EntityTable<DesignSystem, "id">;
  settings!: EntityTable<Settings, "id">;

  constructor() {
    super("claude-design-oss");
    this.version(1).stores({
      projects: "id, name, type, createdAt, updatedAt",
      messages: "id, projectId, createdAt",
      designSystems: "id, name, createdAt",
      settings: "id",
    });
  }
}

let _db: DesignDB | null = null;

export function db(): DesignDB {
  if (typeof window === "undefined") {
    throw new Error("db() may only be called on the client");
  }
  if (!_db) _db = new DesignDB();
  return _db;
}

export async function getSettings(): Promise<Settings> {
  const existing = await db().settings.get("singleton");
  if (existing) return existing;
  await db().settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const current = await getSettings();
  const next = { ...current, ...patch, id: "singleton" as const };
  await db().settings.put(next);
  return next;
}
