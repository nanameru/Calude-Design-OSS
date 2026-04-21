"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { ChatPanel } from "@/components/workspace/ChatPanel";
import {
  PreviewFrame,
  type PreviewMode,
  type SelectionPayload,
} from "@/components/workspace/PreviewFrame";
import { Toolbar } from "@/components/workspace/Toolbar";
import { PresentMode } from "@/components/workspace/PresentMode";
import { TweaksDialog } from "@/components/workspace/TweaksDialog";
import { CommentPopover } from "@/components/workspace/CommentPopover";
import { EditPropertyPanel } from "@/components/workspace/EditPropertyPanel";
import { DrawBar } from "@/components/workspace/DrawBar";
import { ShareMenu } from "@/components/workspace/ShareMenu";
import { BrandMark } from "@/components/ui/Brand";
import { db, type Message } from "@/lib/db";
import { splitDeckFromResponse, fallbackDeck } from "@/lib/llm/extract";
import { uid } from "@/lib/utils";

export default function ProjectWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const autorun = search.get("autorun") === "1";

  const project = useLiveQuery(() => db().projects.get(id), [id]);
  const [deckHtml, setDeckHtml] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [mode, setMode] = React.useState<PreviewMode>("view");
  const modeRef = React.useRef<PreviewMode>("view");
  React.useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Updates from ChatPanel (live-query on messages) must NOT tear down the
  // iframe while the user is actively editing — otherwise selecting an
  // element, or changing a property, would re-render the iframe and clear
  // the highlight + stale out the EditPropertyPanel's element pointer.
  const handleLatestDeckHtml = React.useCallback((html: string | null) => {
    if (modeRef.current === "edit") return;
    setDeckHtml(html);
  }, []);

  // When Edit mode exits, re-sync deckHtml from the persisted message so the
  // iframe reflects all the inline-style edits we debounced to disk.
  React.useEffect(() => {
    if (mode === "edit" || !project) return;
    let ignore = false;
    (async () => {
      const msgs = await db()
        .messages.where("projectId")
        .equals(project.id)
        .sortBy("createdAt");
      const lastAssist = [...msgs]
        .reverse()
        .find((m) => m.role === "assistant" && (m.html || m.text));
      if (ignore || !lastAssist) return;
      const deck =
        lastAssist.html ??
        splitDeckFromResponse(lastAssist.text).deck ??
        fallbackDeck(lastAssist.text);
      if (deck) setDeckHtml(deck);
    })();
    return () => {
      ignore = true;
    };
  }, [mode, project?.id]);
  const [presenting, setPresenting] = React.useState(false);
  const [tweaksOpen, setTweaksOpen] = React.useState(false);
  const [commentSel, setCommentSel] = React.useState<SelectionPayload | null>(null);
  const [editSel, setEditSel] = React.useState<
    { selector: string; element: HTMLElement } | null
  >(null);
  const drawCaptureRef = React.useRef<null | {
    capture: () => string | null;
    clear: () => void;
  }>(null);

  // Queue an instruction + optional image attachment into the chat and trigger autorun
  const pushToChat = React.useCallback(
    async (text: string, attachment?: NonNullable<Message["attachments"]>[number]) => {
      if (!project) return;
      const now = new Date().toISOString();
      await db().messages.add({
        id: uid(),
        projectId: project.id,
        role: "user",
        text,
        attachments: attachment ? [attachment] : undefined,
        createdAt: now,
      });
      await db().projects.update(project.id, { updatedAt: now });
      router.replace(`/project/${project.id}?autorun=1`);
    },
    [project, router]
  );

  React.useEffect(() => {
    if (autorun) {
      const url = new URL(window.location.href);
      url.searchParams.delete("autorun");
      window.history.replaceState({}, "", url.toString());
    }
  }, [autorun]);

  // Exit modes when deck changes out from under us (e.g., new generation).
  React.useEffect(() => {
    setCommentSel(null);
    setEditSel(null);
  }, [deckHtml]);

  if (project === undefined) {
    return (
      <main className="min-h-screen grid place-items-center text-[13px] text-[var(--color-ink-muted)]">
        Loading project…
      </main>
    );
  }
  if (project === null) {
    return (
      <main className="min-h-screen grid place-items-center">
        <div className="text-center">
          <p className="text-[13px] mb-4">Project not found.</p>
          <Link href="/" className="underline text-[13px]">
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  const onPresent = () => deckHtml && setPresenting(true);

  const applyTweak = async (prompt: string) => {
    await pushToChat(prompt);
  };

  const onCommentSubmit = async (text: string) => {
    if (!commentSel) return;
    const instruction = `On the deck, please update the element matched by selector \`${commentSel.selector}\`${
      commentSel.textPreview ? ` (which currently reads: "${commentSel.textPreview}")` : ""
    }.

${text}

Re-emit the full deck with the change applied.`;
    setCommentSel(null);
    setMode("view");
    await pushToChat(instruction);
  };

  const saveEditedHtml = async (newHtml: string) => {
    const messages = await db()
      .messages.where("projectId")
      .equals(project.id)
      .sortBy("createdAt");
    const lastAssistant = [...messages]
      .reverse()
      .find((m) => m.role === "assistant" && (m.html || m.text));
    if (!lastAssistant) return;
    await db().messages.update(lastAssistant.id, {
      html: newHtml,
      text:
        `[Edited manually on ${new Date().toLocaleString()}]\n\n` +
        `<deck-stage>${newHtml}</deck-stage>`,
    });
    await db().projects.update(project.id, {
      updatedAt: new Date().toISOString(),
    });
  };

  const onDrawSubmit = async ({
    imageDataUrl,
    instruction,
  }: {
    imageDataUrl: string;
    instruction: string;
  }) => {
    const attachment = {
      kind: "image" as const,
      name: "draw-annotation.png",
      mediaType: "image/png",
      data: imageDataUrl,
    };
    setMode("view");
    await pushToChat(
      `The attached PNG shows my pen markup overlaid on the current deck preview. ${instruction}\n\nUse the markup to identify what I'm referring to, then re-emit the full deck.`,
      attachment
    );
  };

  return (
    <main className="h-screen flex flex-col">
      <header className="flex items-center gap-3 px-4 h-11 border-b border-[var(--color-border)] bg-white flex-shrink-0">
        <Link
          href="/"
          className="p-1.5 rounded-[var(--radius-sm)] hover:bg-black/5 text-[var(--color-ink-muted)]"
          aria-label="Back to home"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="h-5 w-px bg-[var(--color-border)]" />
        <BrandMark size={18} className="text-[var(--color-accent)]" />
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[13px] font-medium truncate">{project.name}</span>
          <span className="chip">
            {project.type === "prototype" ? "Prototype" : "Slide deck"}
          </span>
          <span className="chip">
            {project.fidelity === "wireframe" ? "Wireframe" : "Hi-fi"}
          </span>
          {project.speakerNotes && <span className="chip chip-highlight">Notes</span>}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => router.refresh()}
            className="p-1.5 rounded-[var(--radius-sm)] hover:bg-black/5 text-[var(--color-ink-muted)]"
            aria-label="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <aside className="w-[400px] flex-shrink-0 border-r border-[var(--color-border)] flex flex-col bg-white">
          <ChatPanel
            project={project}
            onLatestDeckHtml={handleLatestDeckHtml}
            autorun={autorun}
          />
        </aside>

        <section className="flex-1 flex flex-col min-w-0">
          <Toolbar
            zoom={zoom}
            onZoom={setZoom}
            mode={mode}
            onModeChange={setMode}
            onTweak={() => setTweaksOpen(true)}
            onPresent={onPresent}
            disabled={!deckHtml}
            shareSlot={
              deckHtml ? (
                <ShareMenu
                  project={project}
                  deckHtml={deckHtml}
                />
              ) : null
            }
          />

          <div className="flex-1 flex min-h-0">
            <div className="flex-1 min-w-0 relative">
              <PreviewFrame
                deckHtml={deckHtml}
                zoom={zoom}
                mode={mode}
                onCommentPick={setCommentSel}
                onEditPick={(sel, element) =>
                  setEditSel({ selector: sel.selector, element })
                }
                onEditCommit={saveEditedHtml}
                drawCaptureRef={drawCaptureRef}
              />
              {mode === "draw" && deckHtml && (
                <DrawBar
                  onCapture={() => drawCaptureRef.current?.capture() ?? null}
                  onClear={() => drawCaptureRef.current?.clear()}
                  onSubmit={onDrawSubmit}
                  onExit={() => setMode("view")}
                />
              )}
            </div>
            {mode === "edit" && editSel && (
              <EditPropertyPanel
                selector={editSel.selector}
                element={editSel.element}
                onClose={() => setEditSel(null)}
              />
            )}
          </div>
        </section>
      </div>

      {presenting && deckHtml && (
        <PresentMode
          deckHtml={deckHtml}
          onClose={() => setPresenting(false)}
        />
      )}
      <TweaksDialog
        open={tweaksOpen}
        onOpenChange={setTweaksOpen}
        onApply={applyTweak}
      />
      {commentSel && (
        <CommentPopover
          selection={commentSel}
          onSubmit={onCommentSubmit}
          onCancel={() => setCommentSel(null)}
        />
      )}
    </main>
  );
}
