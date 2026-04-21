"use client";

import * as React from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Send, Paperclip, Settings2, X, Image as ImageIcon, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { toast } from "@/components/ui/Toaster";
import {
  db,
  getSettings,
  type DesignSystem,
  type Message,
  type Project,
} from "@/lib/db";
import { buildSystemPrompt } from "@/lib/llm/system-prompt";
import {
  splitDeckFromResponse,
  fallbackDeck,
} from "@/lib/llm/extract";
import { streamChat } from "@/lib/llm/stream";
import { messageToWire } from "@/lib/llm/content";
import { uid } from "@/lib/utils";
import { UserBubble, AssistantBubble } from "@/components/workspace/ChatMessage";
import { ModelPicker } from "@/components/workspace/ModelPicker";

export function ChatPanel({
  project,
  onLatestDeckHtml,
  autorun,
}: {
  project: Project;
  onLatestDeckHtml: (html: string | null) => void;
  autorun?: boolean;
}) {
  const [input, setInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [pendingAttachments, setPendingAttachments] = React.useState<
    NonNullable<Message["attachments"]>
  >([]);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const messages = useLiveQuery(
    () =>
      db()
        .messages.where("projectId")
        .equals(project.id)
        .sortBy("createdAt"),
    [project.id],
    []
  );
  const designSystems = useLiveQuery(
    () => db().designSystems.toArray(),
    [],
    []
  );

  React.useEffect(() => {
    if (!messages) return;
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role === "assistant") {
        const deck =
          m.html ?? splitDeckFromResponse(m.text).deck ?? fallbackDeck(m.text);
        onLatestDeckHtml(deck ?? null);
        return;
      }
    }
    onLatestDeckHtml(null);
  }, [messages, onLatestDeckHtml]);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages?.length, busy]);

  const send = React.useCallback(async () => {
    const trimmed = input.trim();
    if ((!trimmed && pendingAttachments.length === 0) || busy) return;
    const attachments = pendingAttachments;
    setInput("");
    setPendingAttachments([]);
    await sendMessage(trimmed, attachments);
  }, [input, busy, pendingAttachments]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendMessage = React.useCallback(
    async (
      text: string,
      attachments: NonNullable<Message["attachments"]> = []
    ) => {
      setBusy(true);
      const now = new Date().toISOString();
      await db().messages.add({
        id: uid(),
        projectId: project.id,
        role: "user",
        text,
        attachments: attachments.length ? attachments : undefined,
        createdAt: now,
      });
      await db().projects.update(project.id, { updatedAt: now });

      try {
        const settings = await getSettings();
        // No early bail — if Settings has no key, the server will try env fallback
        // (ANTHROPIC_API_KEY / OPENAI_API_KEY in .env.local) and return a clear
        // 401 if both are missing.

        const ds: DesignSystem | null =
          project.designSystemId && designSystems
            ? designSystems.find((d) => d.id === project.designSystemId) ?? null
            : null;

        const systemPrompt = buildSystemPrompt({
          projectType: project.type,
          fidelity: project.fidelity,
          designSystem: ds,
          speakerNotes: !!project.speakerNotes,
        });

        const currentMessages = await db()
          .messages.where("projectId")
          .equals(project.id)
          .sortBy("createdAt");

        const payload = {
          provider: settings.provider,
          model:
            settings.provider === "anthropic"
              ? settings.anthropicModel
              : settings.openaiModel,
          apiKey:
            settings.provider === "anthropic"
              ? settings.anthropicKey
              : settings.openaiKey,
          baseUrl:
            settings.provider === "openai-compat"
              ? settings.openaiBaseUrl
              : undefined,
          systemPrompt,
          // Use messageToWire so user messages with image/PDF attachments
          // expand into Anthropic content-block format.
          messages: currentMessages.map(messageToWire),
        };

        // Create an empty assistant message up-front, then stream text into it.
        // This lets the UI show the animation placeholder + growing preamble
        // the moment the first token arrives.
        const assistantId = uid();
        await db().messages.add({
          id: assistantId,
          projectId: project.id,
          role: "assistant",
          text: "",
          createdAt: new Date().toISOString(),
        });

        let accumulated = "";
        let dbFlushTimer: ReturnType<typeof setTimeout> | null = null;
        const scheduleFlush = () => {
          if (dbFlushTimer) return;
          dbFlushTimer = setTimeout(async () => {
            dbFlushTimer = null;
            await db().messages.update(assistantId, { text: accumulated });
          }, 120); // debounce writes to Dexie while streaming
        };

        let failedDetail: string | null = null;
        await streamChat(payload, {
          onText: (chunk) => {
            accumulated += chunk;
            scheduleFlush();
          },
          onError: (detail) => {
            failedDetail = detail;
            toast({
              title: "Generation failed",
              description: detail,
              variant: "error",
            });
          },
          onDone: () => {},
        });

        if (dbFlushTimer) {
          clearTimeout(dbFlushTimer);
          dbFlushTimer = null;
        }

        if (failedDetail && !accumulated) {
          // Persist the error on the placeholder so the UI can show a Retry.
          await db().messages.update(assistantId, {
            text: "",
            error: failedDetail,
          });
          setBusy(false);
          return;
        }

        const deckMatch =
          splitDeckFromResponse(accumulated).deck ??
          fallbackDeck(accumulated);
        await db().messages.update(assistantId, {
          text: accumulated,
          html: deckMatch ?? undefined,
          error: failedDetail ?? undefined,
        });
        await db().projects.update(project.id, {
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        toast({
          title: "Network error",
          description: err instanceof Error ? err.message : String(err),
          variant: "error",
        });
      } finally {
        setBusy(false);
      }
    },
    [project, designSystems]
  );

  const retry = React.useCallback(
    async (failedMessageId: string) => {
      const all = await db()
        .messages.where("projectId")
        .equals(project.id)
        .sortBy("createdAt");
      const idx = all.findIndex((m) => m.id === failedMessageId);
      if (idx === -1) return;
      // Find the user message that triggered this assistant turn.
      let userMsg: typeof all[number] | undefined;
      for (let i = idx - 1; i >= 0; i--) {
        if (all[i].role === "user") {
          userMsg = all[i];
          break;
        }
      }
      if (!userMsg) return;
      // Drop the failed placeholder and resend.
      await db().messages.delete(failedMessageId);
      await sendMessage(userMsg.text);
    },
    [project.id] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const autorunDone = React.useRef(false);
  React.useEffect(() => {
    if (!autorun || autorunDone.current || !messages) return;
    const lastUser = [...messages]
      .reverse()
      .find((m) => m.role === "user");
    const hasAssistant = messages.some((m) => m.role === "assistant");
    if (lastUser && !hasAssistant && !busy) {
      autorunDone.current = true;
      sendMessage(lastUser.text).catch(() => {});
    }
  }, [autorun, messages, busy, sendMessage]);

  const onPickFiles = async (files: FileList | File[]) => {
    const newAttachments: NonNullable<Message["attachments"]> = [];
    const list = Array.from(files);
    for (const file of list) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds 10MB — skipped.`,
          variant: "error",
        });
        continue;
      }
      const kind: "image" | "pdf" | null =
        file.type.startsWith("image/")
          ? "image"
          : file.type === "application/pdf"
          ? "pdf"
          : null;
      if (kind) {
        const dataUrl = await fileToDataUrl(file);
        newAttachments.push({
          kind,
          name: file.name,
          mediaType: file.type,
          data: dataUrl,
        });
      } else if (
        file.name.endsWith(".md") ||
        file.name.endsWith(".txt") ||
        file.name.endsWith(".html")
      ) {
        // Legacy text import — append to the input box as before.
        const text = await file.text();
        setInput((prev) =>
          [prev.trim(), `\n\n--- Imported from ${file.name} ---\n\n${text}`]
            .filter(Boolean)
            .join("")
        );
      } else {
        toast({
          title: "Unsupported file type",
          description: `${file.name} (${file.type || "unknown"})`,
          variant: "error",
        });
      }
    }
    if (newAttachments.length) {
      setPendingAttachments((prev) => [...prev, ...newAttachments]);
    }
  };

  const removeAttachment = (idx: number) =>
    setPendingAttachments((prev) => prev.filter((_, i) => i !== idx));

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center px-4 h-10 border-b border-[var(--color-border)] flex-shrink-0 gap-1">
        <div className="relative h-10 px-2.5 text-[12px] font-medium text-[var(--color-ink)] inline-flex items-center">
          Chat
          <span className="absolute inset-x-2 bottom-0 h-[2px] bg-[var(--color-accent)]" />
        </div>
        <span className="mono text-[10px] text-[var(--color-ink-subtle)] ml-2">
          Click <b className="text-[var(--color-ink-muted)]">Comment</b> in the toolbar → on an element to leave a pinned note.
        </span>
        <div className="ml-auto">
          <Link
            href="/settings"
            className="p-1.5 rounded-[var(--radius-sm)] hover:bg-black/5 text-[var(--color-ink-muted)] inline-flex"
            aria-label="Settings"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-auto px-4 py-5 space-y-6 scrollbar-thin bg-[var(--color-surface-sunken)]"
      >
        {(!messages || messages.length === 0) && (
          <WelcomeState type={project.type} />
        )}
        {messages?.map((m, i) => {
          const isLast = i === messages.length - 1;
          const inProgress = busy && isLast && m.role === "assistant";
          return (
            <MessageRow
              key={m.id}
              message={m}
              project={project}
              inProgress={inProgress}
              onRetry={retry}
            />
          );
        })}
      </div>

      <div className="border-t border-[var(--color-border)] p-3 bg-white flex-shrink-0">
          <div className="rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-white focus-within:border-[var(--color-accent)] focus-within:shadow-[0_0_0_3px_var(--color-accent-soft)] transition-[border-color,box-shadow]">
            {pendingAttachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5 p-2 border-b border-[var(--color-border)]">
                {pendingAttachments.map((a, i) => (
                  <AttachmentChip
                    key={i}
                    attachment={a}
                    onRemove={() => removeAttachment(i)}
                  />
                ))}
              </div>
            )}
            <Textarea
              placeholder={
                pendingAttachments.length
                  ? "Add a note about what to do with the attachment(s)…"
                  : "Describe what you want to create…"
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  send();
                }
              }}
              onPaste={async (e) => {
                const items = Array.from(e.clipboardData.files);
                if (items.length) {
                  e.preventDefault();
                  await onPickFiles(items);
                }
              }}
              rows={3}
              className="border-0 focus:shadow-none"
              disabled={busy}
            />
            <div className="flex items-center gap-1 px-2 py-1.5 border-t border-[var(--color-border)]">
              <AttachButton onPick={onPickFiles} />
              <ModelPicker />
              <div className="flex-1" />
              <span className="mono text-[10px] text-[var(--color-ink-subtle)] mr-1 hidden sm:inline">
                ⌘↵
              </span>
              <Button
                size="sm"
                variant={
                  input.trim() || pendingAttachments.length
                    ? "accent"
                    : "ghost"
                }
                onClick={send}
                disabled={
                  (!input.trim() && pendingAttachments.length === 0) || busy
                }
              >
                <Send className="h-3 w-3" />
                Send
              </Button>
            </div>
          </div>
        </div>
    </div>
  );
}

function MessageRow({
  message,
  project,
  inProgress = false,
  onRetry,
}: {
  message: Message;
  project: Project;
  inProgress?: boolean;
  onRetry?: (id: string) => void;
}) {
  if (message.role === "user") return <UserBubble message={message} />;
  const deck =
    message.html ??
    splitDeckFromResponse(message.text).deck ??
    fallbackDeck(message.text);
  return (
    <AssistantBubble
      message={message}
      project={project}
      deckHtml={deck ?? null}
      fileNameHint={`${project.name || "deck"}.pptx`}
      inProgress={inProgress}
      onRetry={onRetry}
    />
  );
}

function WelcomeState({ type }: { type: Project["type"] }) {
  return (
    <div className="rounded-[var(--radius-md)] bg-white border border-[var(--color-border)] p-4">
      <div className="chip mb-3">Empty session</div>
      <p className="text-[13px] mb-3 leading-relaxed">
        Describe your {type === "prototype" ? "prototype" : "slide deck"} and
        press <kbd className="mono text-[10px] bg-[var(--color-canvas)] border border-[var(--color-border-strong)] px-1 py-0.5 rounded">⌘↵</kbd> to ship it.
      </p>
      <div className="text-[11px] text-[var(--color-ink-muted)] mono leading-relaxed space-y-1">
        <div>› Quarterly board review, 10 slides, navy + orange</div>
        <div>› Product roadmap 2026, 5 slides, minimal mono</div>
        <div>› Hiring pitch, 6 slides, warm photography</div>
      </div>
    </div>
  );
}


async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function AttachButton({
  onPick,
}: {
  onPick: (files: FileList | File[]) => void;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp,application/pdf,.html,.md,.txt"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onPick(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        onClick={() => ref.current?.click()}
        className="h-6 px-2 rounded-[var(--radius-xs)] text-[11px] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-black/5 inline-flex items-center gap-1"
        title="Attach image, PDF, or text"
      >
        <Paperclip className="h-3 w-3" />
        Attach
      </button>
    </>
  );
}

function AttachmentChip({
  attachment,
  onRemove,
}: {
  attachment: NonNullable<Message["attachments"]>[number];
  onRemove: () => void;
}) {
  const isImage = attachment.kind === "image";
  return (
    <div className="relative group inline-flex items-center gap-1.5 pl-1 pr-1 py-1 rounded-[var(--radius-xs)] border border-[var(--color-border-strong)] bg-white max-w-[200px]">
      {isImage ? (
        <img
          src={attachment.data}
          alt={attachment.name}
          className="h-7 w-7 rounded-[var(--radius-xs)] object-cover flex-shrink-0"
        />
      ) : (
        <div className="h-7 w-7 rounded-[var(--radius-xs)] bg-[var(--color-canvas-muted)] grid place-items-center flex-shrink-0">
          <FileText className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="text-[11px] font-medium truncate leading-tight">
          {attachment.name}
        </div>
        <div className="mono text-[9px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)]">
          {attachment.kind}
        </div>
      </div>
      <button
        onClick={onRemove}
        className="p-0.5 rounded-[var(--radius-xs)] hover:bg-black/5 text-[var(--color-ink-muted)]"
        aria-label={`Remove ${attachment.name}`}
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
