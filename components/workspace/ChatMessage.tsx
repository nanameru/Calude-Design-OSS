"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Download,
  FileText,
  KeyRound,
  Loader2,
  Settings as SettingsIcon,
  Sparkles,
  User,
  ChevronDown,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BrandMark } from "@/components/ui/Brand";
import { DeckBuildingAnimation } from "@/components/ui/DeckBuildingAnimation";
import { toast } from "@/components/ui/Toaster";
import {
  createExportJob,
  ExportError,
  pollUntilDone,
  triggerDownload,
  type ExportStatus,
} from "@/lib/pptx/client";
import { sanitizeForPptx, safePptxFileName } from "@/lib/pptx/sanitize";
import { getSettings } from "@/lib/db";
import { splitDeckFromResponse, countSlides } from "@/lib/llm/extract";
import type { Message, Project } from "@/lib/db";

export function UserBubble({ message }: { message: Message }) {
  const atts = message.attachments ?? [];
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 w-6 h-6 rounded-[var(--radius-xs)] bg-[var(--color-ink)] text-white grid place-items-center mt-0.5">
        <User className="h-3 w-3" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)] mb-1">
          You
        </div>
        {atts.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {atts.map((a, i) =>
              a.kind === "image" ? (
                <img
                  key={i}
                  src={a.data}
                  alt={a.name}
                  className="max-h-32 rounded-[var(--radius-xs)] border border-[var(--color-border)] object-cover"
                />
              ) : (
                <div
                  key={i}
                  className="inline-flex items-center gap-1.5 pl-2 pr-2.5 py-1.5 rounded-[var(--radius-xs)] border border-[var(--color-border)] bg-white text-[11px]"
                >
                  <FileText className="h-3 w-3 text-[var(--color-ink-muted)]" />
                  <span className="truncate max-w-[180px]">{a.name}</span>
                  <span className="mono text-[9px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)]">
                    {a.kind}
                  </span>
                </div>
              )
            )}
          </div>
        )}
        {message.text && (
          <div className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--color-ink)]">
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
}

export function AssistantBubble({
  message,
  project,
  deckHtml,
  fileNameHint,
  inProgress = false,
  onRetry,
}: {
  message: Message;
  project: Project;
  deckHtml: string | null;
  fileNameHint: string;
  /** True while this message is still receiving stream chunks. */
  inProgress?: boolean;
  onRetry?: (id: string) => void;
}) {
  const { preamble, deckStarted } = React.useMemo(
    () => splitDeckFromResponse(message.text),
    [message.text]
  );

  // Decide what to show in the "deck slot":
  //  - animation if we're still generating OR the model has started a
  //    <deck-stage> that isn't closed yet
  //  - nothing until the model has written any preamble, to avoid a flash of
  //    an empty bubble before the first token arrives
  const showDeck = !!deckHtml;
  const showAnimation =
    !showDeck && (inProgress || deckStarted);

  return (
    <div className="flex gap-3">
      <div
        className={`flex-shrink-0 w-6 h-6 rounded-[var(--radius-xs)] bg-[var(--color-accent-soft)] grid place-items-center mt-0.5 ${
          inProgress ? "animate-pulse" : ""
        }`}
      >
        <BrandMark size={14} className="text-[var(--color-accent)]" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)] mb-1">
          Deckcraft
        </div>

        {preamble ? (
          <div className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--color-ink)] mb-3">
            {preamble}
            {inProgress && !deckStarted && (
              <span className="inline-block w-[7px] h-[13px] align-[-2px] ml-[2px] bg-[var(--color-accent)] animate-pulse" />
            )}
          </div>
        ) : inProgress ? (
          <div className="text-[12px] text-[var(--color-ink-muted)] mb-3 italic">
            Thinking through the structure…
          </div>
        ) : null}

        {showAnimation && (
          <DeckBuildingAnimation
            className="mb-2"
            label={deckStarted ? "Rendering slides" : "Composing slides"}
            hint={
              deckStarted
                ? "Laying out sections into .slide frames"
                : "Usually 20–60 seconds"
            }
          />
        )}

        {showDeck && deckHtml && (
          <>
            <HtmlArtifact
              fileName={`${project.name || "deck"}.html`}
              html={deckHtml}
            />
            <ExportAction
              deckHtml={deckHtml}
              fileName={fileNameHint}
              projectName={project.name}
            />
          </>
        )}

        {message.error && !inProgress && (
          <ErrorWithRetry
            detail={message.error}
            onRetry={onRetry ? () => onRetry(message.id) : undefined}
          />
        )}
      </div>
    </div>
  );
}

function ErrorWithRetry({
  detail,
  onRetry,
}: {
  detail: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-[var(--radius-sm)] border border-red-200 bg-red-50 p-3 text-[12px]">
      <div className="flex items-start gap-2 mb-2">
        <AlertCircle className="h-3.5 w-3.5 text-red-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="font-semibold text-red-700 mb-0.5">
            Generation failed
          </div>
          <div className="text-[11px] text-red-900/80 leading-relaxed whitespace-pre-wrap break-words">
            {detail}
          </div>
        </div>
      </div>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          <RefreshCw className="h-3 w-3" />
          Try again
        </Button>
      )}
    </div>
  );
}

function HtmlArtifact({ fileName, html }: { fileName: string; html: string }) {
  const slides = React.useMemo(() => countSlides(html), [html]);
  const download = () => {
    const blob = new Blob(
      [`<!doctype html><html><body>${html}</body></html>`],
      { type: "text/html" }
    );
    const url = URL.createObjectURL(blob);
    triggerDownload(url, fileName);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <button
      onClick={download}
      className="w-full mb-2 flex items-center gap-2 px-2.5 py-2 rounded-[var(--radius-sm)] bg-white border border-[var(--color-border)] hover:border-[var(--color-ink-subtle)] text-[12px] text-left transition-colors"
    >
      <FileText className="h-3.5 w-3.5 text-[var(--color-ink-muted)] flex-shrink-0" />
      <span className="flex-1 truncate">{fileName}</span>
      <span className="chip py-[1px] px-1.5 text-[9px]">
        {slides} slide{slides === 1 ? "" : "s"}
      </span>
    </button>
  );
}

function ExportAction({
  deckHtml,
  fileName,
  projectName,
}: {
  deckHtml: string;
  fileName: string;
  projectName: string;
}) {
  const [status, setStatus] = React.useState<ExportStatus | "idle">("idle");
  const [progress, setProgress] = React.useState("");
  const [needsKey, setNeedsKey] = React.useState(false);

  const runExport = async () => {
    const settings = await getSettings();
    // No early bail — if Settings has no key, the server falls back to
    // HTML2PPTX_API_KEY in .env.local and surfaces a 401 if both are missing.
    setNeedsKey(false);
    setStatus("queued");
    setProgress("Queued in html2pptx.app…");
    try {
      const cleanHtml = sanitizeForPptx(deckHtml);
      const safeName = safePptxFileName(fileName || projectName || "deck");
      const job = await createExportJob({
        apiKey: settings.html2pptxKey,
        baseUrl: settings.html2pptxBaseUrl,
        fileName: safeName,
        html: cleanHtml,
      });
      setStatus(job.status);
      const finalJob = await pollUntilDone({
        jobId: job.jobId,
        apiKey: settings.html2pptxKey,
        baseUrl: settings.html2pptxBaseUrl,
        onStatus: (j) => {
          setStatus(j.status);
          if (j.status === "processing") setProgress("Rendering slides…");
        },
      });
      if (finalJob.status === "completed" && finalJob.downloadUrl) {
        triggerDownload(finalJob.downloadUrl, finalJob.fileName ?? safeName);
        setProgress("Downloaded");
        toast({
          title: "PPTX exported",
          description: `${finalJob.slideCount ?? "?"} slides · editable`,
        });
      } else {
        setStatus("failed");
        setProgress(
          finalJob.message ?? finalJob.detail ?? "Export failed."
        );
        toast({
          title: "Export failed",
          description: finalJob.detail ?? finalJob.message,
          variant: "error",
        });
      }
    } catch (err) {
      const isMissingKey =
        err instanceof ExportError && err.code === "missing_api_key";
      setStatus("failed");
      if (isMissingKey) {
        // Don't show a red error toast — this is a conversion moment, not a bug.
        setNeedsKey(true);
        setProgress("API key required");
        return;
      }
      const message = err instanceof Error ? err.message : String(err);
      setProgress(message);
      toast({
        title: "Export failed",
        description: message,
        variant: "error",
      });
    }
  };

  return (
    <div>
      <Button
        size="sm"
        variant="accent"
        onClick={runExport}
        disabled={status === "queued" || status === "processing"}
        className="mb-2"
      >
        <Sparkles className="h-3 w-3" />
        Export as PPTX (editable)
      </Button>
      {needsKey ? (
        <UpgradeCTA />
      ) : (
        status !== "idle" && (
          <ExportProgress status={status} progress={progress} />
        )
      )}
    </div>
  );
}

/**
 * Conversion card shown when the user tries to export without an API key.
 * Reframes the 401 error as a product upgrade path toward html2pptx.app.
 */
function UpgradeCTA() {
  return (
    <div className="relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-ink)] text-white">
      <div className="absolute inset-0 grid-bg-fine opacity-[0.12] pointer-events-none" />
      <div className="relative p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 h-8 w-8 rounded-[var(--radius-sm)] bg-[var(--color-highlight)] text-[var(--color-highlight-ink)] grid place-items-center">
            <KeyRound className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="chip chip-highlight">Unlock PPTX export</span>
            </div>
            <h4 className="display text-[16px] font-semibold tracking-tight leading-tight mb-1">
              Get your html2pptx.app key
            </h4>
            <p className="text-[12px] leading-relaxed text-white/75 mb-3">
              Deckcraft uses{" "}
              <span className="mono text-[11px] px-1 py-0.5 rounded bg-white/10">
                html2pptx.app
              </span>{" "}
              to convert your HTML into a{" "}
              <span className="font-medium text-white">fully editable</span>{" "}
              PowerPoint — text stays editable, shapes stay shapes, no raster
              screenshots. Grab a key to start exporting.
            </p>

            <ul className="space-y-1 mb-4 text-[11.5px] text-white/70">
              <li className="flex items-center gap-1.5">
                <Check className="h-3 w-3 text-[var(--color-highlight)] flex-shrink-0" />
                Editable text, shapes & tables (not screenshots)
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="h-3 w-3 text-[var(--color-highlight)] flex-shrink-0" />
                Free tier to try — upgrade only when you need more
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="h-3 w-3 text-[var(--color-highlight)] flex-shrink-0" />
                Your key stays in your browser (IndexedDB)
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://html2pptx.app/?utm_source=deckcraft&utm_medium=export_cta&utm_campaign=missing_key"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] text-[12px] font-semibold transition-[background,color,box-shadow] select-none bg-[var(--color-highlight)] text-[var(--color-highlight-ink)] hover:brightness-95 h-8 px-3"
              >
                Get API key
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/settings"
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] text-[12px] font-medium transition-colors select-none bg-white/10 text-white hover:bg-white/15 h-8 px-3"
              >
                <SettingsIcon className="h-3.5 w-3.5" />
                Paste key in Settings
              </Link>
              <a
                href="https://html2pptx.app/pricing?utm_source=deckcraft&utm_medium=export_cta&utm_campaign=missing_key"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-white/55 hover:text-white/80 underline underline-offset-2 decoration-white/25 ml-auto"
              >
                See pricing
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExportProgress({
  status,
  progress,
}: {
  status: ExportStatus | "idle";
  progress: string;
}) {
  const [open, setOpen] = React.useState(true);
  const busy = status === "queued" || status === "processing";
  return (
    <div className="rounded-[var(--radius-sm)] bg-white border border-[var(--color-border)] text-[11px] overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-2.5 py-2 text-left hover:bg-[var(--color-canvas)]"
      >
        {busy ? (
          <Loader2 className="h-3 w-3 animate-spin text-[var(--color-accent)] flex-shrink-0" />
        ) : status === "completed" ? (
          <Download className="h-3 w-3 text-emerald-600 flex-shrink-0" />
        ) : (
          <Download className="h-3 w-3 text-red-500 flex-shrink-0" />
        )}
        <span className="flex-1 truncate">
          {status === "completed"
            ? "Download started · editable format"
            : status === "failed"
            ? `Failed: ${progress}`
            : progress || "Converting to PPTX…"}
        </span>
        <ChevronDown
          className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="px-2.5 pb-2 text-[var(--color-ink-muted)]">
          {status === "queued" && "Queued on html2pptx.app. Typically 5–15s."}
          {status === "processing" && "Converting .slide sections into editable PPTX shapes."}
          {status === "completed" &&
            "Your PowerPoint is downloading. Text is fully editable — no raster screenshots."}
          {status === "failed" && "See toast for details. Retry when ready."}
        </div>
      )}
    </div>
  );
}
