"use client";

import * as React from "react";
import { buildDeckDocument } from "@/lib/present";
import { buildCssPath, shortTextPreview } from "@/lib/selector";

export type PreviewMode = "view" | "comment" | "edit" | "draw";

export interface SelectionPayload {
  selector: string;
  textPreview: string;
  rect: { top: number; left: number; width: number; height: number };
}

export interface PreviewFrameProps {
  deckHtml: string | null;
  zoom?: number;
  mode?: PreviewMode;
  /** Called when user clicks an element in Comment mode. */
  onCommentPick?: (sel: SelectionPayload) => void;
  /** Called when user clicks an element in Edit mode. */
  onEditPick?: (sel: SelectionPayload, element: HTMLElement) => void;
  /** Called when the underlying DOM changes in Edit mode (for persistence). */
  onEditCommit?: (html: string) => void;
  /** Ref that exposes a drawCanvasPng() method for Draw mode capture. */
  drawCaptureRef?: React.MutableRefObject<null | {
    capture: () => string | null;
    clear: () => void;
  }>;
}

const HIGHLIGHT_STYLE = `
  ._dc_hover { outline: 2px solid #3d3afa !important; outline-offset: 2px !important; cursor: pointer !important; }
  ._dc_selected { outline: 2px solid #d7ff3a !important; outline-offset: 2px !important; }
  ._dc_mode body { cursor: crosshair !important; }
`;

export function PreviewFrame({
  deckHtml,
  zoom = 1,
  mode = "view",
  onCommentPick,
  onEditPick,
  onEditCommit,
  drawCaptureRef,
}: PreviewFrameProps) {
  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const wrapperRef = React.useRef<HTMLDivElement>(null);

  const srcDoc = React.useMemo(() => {
    if (!deckHtml) return EMPTY_HTML;
    return buildDeckDocument(deckHtml);
  }, [deckHtml]);

  // ---- Interactive modes: attach listeners into iframe.contentDocument ----
  React.useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const attach = () => {
      const doc = iframe.contentDocument;
      if (!doc) return;

      // Inject highlight stylesheet
      let styleEl = doc.getElementById("_dc_style") as HTMLStyleElement | null;
      if (!styleEl) {
        styleEl = doc.createElement("style");
        styleEl.id = "_dc_style";
        styleEl.textContent = HIGHLIGHT_STYLE;
        doc.head.appendChild(styleEl);
      }
      // Clear any prior highlights
      doc.querySelectorAll("._dc_hover, ._dc_selected").forEach((el) => {
        el.classList.remove("_dc_hover", "_dc_selected");
      });

      if (mode === "view" || mode === "draw") {
        doc.documentElement.classList.remove("_dc_mode");
        return;
      }

      doc.documentElement.classList.add("_dc_mode");

      const onEnter = (e: Event) => {
        const t = e.target as Element | null;
        if (!t || t.nodeType !== 1) return;
        if (t === doc.body || t === doc.documentElement) return;
        (t as Element).classList.add("_dc_hover");
      };
      const onLeave = (e: Event) => {
        const t = e.target as Element | null;
        if (t && t.classList) t.classList.remove("_dc_hover");
      };
      const onClick = (e: Event) => {
        e.preventDefault();
        e.stopPropagation();
        const t = e.target as Element | null;
        if (!t || t.nodeType !== 1) return;
        if (t === doc.body || t === doc.documentElement) return;

        doc.querySelectorAll("._dc_selected").forEach((el) =>
          el.classList.remove("_dc_selected")
        );
        t.classList.add("_dc_selected");

        const rect = (t as HTMLElement).getBoundingClientRect();
        const iframeRect = iframe.getBoundingClientRect();
        const payload: SelectionPayload = {
          selector: buildCssPath(t, doc.body),
          textPreview: shortTextPreview(t),
          rect: {
            top: iframeRect.top + rect.top,
            left: iframeRect.left + rect.left,
            width: rect.width,
            height: rect.height,
          },
        };

        if (mode === "comment" && onCommentPick) {
          onCommentPick(payload);
        } else if (mode === "edit" && onEditPick) {
          onEditPick(payload, t as HTMLElement);
        }
      };

      doc.body.addEventListener("mouseover", onEnter, true);
      doc.body.addEventListener("mouseout", onLeave, true);
      doc.body.addEventListener("click", onClick, true);

      // Cleanup stored on the element for the next re-attach cycle.
      (
        doc.body as unknown as {
          __dc_cleanup?: () => void;
        }
      ).__dc_cleanup = () => {
        doc.body.removeEventListener("mouseover", onEnter, true);
        doc.body.removeEventListener("mouseout", onLeave, true);
        doc.body.removeEventListener("click", onClick, true);
        doc.documentElement.classList.remove("_dc_mode");
        doc.querySelectorAll("._dc_hover, ._dc_selected").forEach((el) =>
          el.classList.remove("_dc_hover", "_dc_selected")
        );
      };
    };

    // Cleanup previous listeners if any
    const prevDoc = iframe.contentDocument;
    (
      prevDoc?.body as unknown as { __dc_cleanup?: () => void } | undefined
    )?.__dc_cleanup?.();

    if (iframe.contentDocument?.readyState === "complete") {
      attach();
    } else {
      iframe.addEventListener("load", attach, { once: true });
    }

    return () => {
      const doc = iframe.contentDocument;
      (
        doc?.body as unknown as { __dc_cleanup?: () => void } | undefined
      )?.__dc_cleanup?.();
    };
  }, [mode, srcDoc, onCommentPick, onEditPick]);

  // ---- Edit-mode persistence: on every DOM mutation, debounce-save. ----
  React.useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || mode !== "edit" || !onEditCommit) return;

    const attachObserver = () => {
      const doc = iframe.contentDocument;
      if (!doc) return;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const obs = new MutationObserver(() => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          // Strip our injected helpers before committing.
          const clone = doc.body.cloneNode(true) as HTMLElement;
          clone.querySelectorAll("._dc_hover, ._dc_selected").forEach((el) => {
            el.classList.remove("_dc_hover", "_dc_selected");
            if (!el.getAttribute("class")) el.removeAttribute("class");
          });
          const styleEl = clone.querySelector("#_dc_style");
          if (styleEl) styleEl.remove();
          // Unwrap preview-only ._dc_frame divs so the saved HTML is pure
          // deck markup (what html2pptx + Present mode expect).
          clone.querySelectorAll("._dc_frame").forEach((frame) => {
            const parent = frame.parentNode;
            if (!parent) return;
            while (frame.firstChild) parent.insertBefore(frame.firstChild, frame);
            parent.removeChild(frame);
          });
          onEditCommit(clone.innerHTML);
        }, 400);
      });
      // Only watch the mutations the Edit panel actually produces: inline
      // `style` changes and content edits. Watching `class` would re-fire on
      // every `_dc_selected` / `_dc_hover` toggle and cause save-loops.
      obs.observe(doc.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["style"],
        characterData: true,
      });
      return () => {
        if (timer) clearTimeout(timer);
        obs.disconnect();
      };
    };

    if (iframe.contentDocument?.readyState === "complete") {
      return attachObserver();
    }
    let cleanup: (() => void) | undefined;
    const onLoad = () => {
      cleanup = attachObserver();
    };
    iframe.addEventListener("load", onLoad, { once: true });
    return () => {
      iframe.removeEventListener("load", onLoad);
      cleanup?.();
    };
  }, [mode, srcDoc, onEditCommit]);

  // ---- Draw mode: expose capture via ref ----
  React.useEffect(() => {
    if (!drawCaptureRef) return;
    drawCaptureRef.current = {
      capture: () => {
        const c = canvasRef.current;
        if (!c) return null;
        return c.toDataURL("image/png");
      },
      clear: () => {
        const c = canvasRef.current;
        if (!c) return;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, c.width, c.height);
      },
    };
  }, [drawCaptureRef]);

  // Draw canvas pointer handlers
  React.useEffect(() => {
    if (mode !== "draw") return;
    const c = canvasRef.current;
    const wrap = wrapperRef.current;
    if (!c || !wrap) return;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      c.width = rect.width;
      c.height = rect.height;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = "#ff2a6d";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    };
    resize();
    window.addEventListener("resize", resize);

    let drawing = false;
    const ctx = c.getContext("2d")!;
    const pos = (ev: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: ev.clientX - r.left, y: ev.clientY - r.top };
    };
    const down = (ev: PointerEvent) => {
      drawing = true;
      const p = pos(ev);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    };
    const move = (ev: PointerEvent) => {
      if (!drawing) return;
      const p = pos(ev);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    };
    const up = () => {
      drawing = false;
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("resize", resize);
    };
  }, [mode]);

  return (
    <div className="w-full h-full bg-[var(--color-canvas)] grid-bg relative overflow-hidden">
      <div className="absolute inset-0 overflow-auto scrollbar-thin p-6">
        <div
          ref={wrapperRef}
          className="mx-auto transition-all relative"
          style={{
            maxWidth: `${Math.max(800, 1200 * zoom)}px`,
          }}
        >
          <div className="rounded-[var(--radius-md)] overflow-hidden border border-[var(--color-border-strong)] shadow-[0_12px_36px_-16px_rgba(0,0,0,0.2)] bg-white relative">
            <iframe
              ref={iframeRef}
              srcDoc={srcDoc}
              sandbox="allow-same-origin"
              title="Slide preview"
              className="w-full block"
              style={{
                height: "calc(100vh - 160px)",
                border: "none",
              }}
            />
            {mode === "draw" && (
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full"
                style={{ pointerEvents: "auto", cursor: "crosshair" }}
              />
            )}
          </div>
          {mode !== "view" && (
            <div className="absolute top-2 left-1/2 -translate-x-1/2 chip chip-accent">
              {mode} mode · click{mode === "draw" ? " & drag" : ""} on an element
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const EMPTY_HTML = `<!doctype html><html><head><style>
html,body{margin:0;padding:0;height:100%;background:transparent;font-family:Inter,system-ui,sans-serif;color:#6b6b68;}
.empty{height:100%;min-height:600px;display:grid;place-items:center;text-align:center;}
.empty-inner{max-width:440px;padding:40px;}
.empty .badge{font-family:"JetBrains Mono",monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;padding:3px 7px;border:1px solid #c8c8c2;border-radius:3px;display:inline-block;margin-bottom:16px;color:#6b6b68;}
.empty h2{font-family:"Fraunces",Georgia,serif;font-weight:600;font-size:24px;letter-spacing:-0.02em;margin:0 0 6px;color:#0c0c0c;}
.empty p{font-size:13px;line-height:1.6;margin:0;}
.empty code{font-family:"JetBrains Mono",monospace;font-size:11px;background:#ebebff;color:#1a1a78;padding:1px 5px;border-radius:3px;}
</style></head><body><div class="empty"><div class="empty-inner"><span class="badge">Empty</span><h2>Nothing to preview yet</h2><p>Describe your deck in the chat and press <code>⌘↵</code> to ship it.</p></div></div></body></html>`;
