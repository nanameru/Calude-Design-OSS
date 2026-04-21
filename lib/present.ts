"use client";

export interface SplitDeck {
  globalStyle: string;
  slides: string[];
}

const INTRINSIC_W = 1600;
const INTRINSIC_H = 900;

/**
 * Wrap each <section class="slide"> in a scaling frame so the 1600x900
 * intrinsic size fits whatever viewport width the iframe has. Uses container
 * query units (cqw) so no JS is needed.
 */
function wrapSlides(deckHtml: string): string {
  if (typeof window === "undefined") return deckHtml;
  const doc = new DOMParser().parseFromString(
    `<!doctype html><html><body>${deckHtml}</body></html>`,
    "text/html"
  );

  // Pull slides + any speaker-notes asides in document order. Everything
  // else (stray preamble text nodes, markdown list cruft) is discarded so
  // it doesn't break the flex layout or leak into the preview.
  const wantedTags = new Set(["SECTION", "ASIDE", "STYLE"]);
  const keepers: Element[] = [];
  doc.body.childNodes.forEach((n) => {
    if (n.nodeType === 1) {
      const el = n as Element;
      if (
        wantedTags.has(el.tagName) &&
        (el.tagName !== "SECTION" || el.classList.contains("slide"))
      ) {
        keepers.push(el);
      }
      // Also search descendants for deeply-nested slides that drifted.
      if (el.tagName !== "SECTION") {
        el.querySelectorAll("section.slide").forEach((s) => keepers.push(s));
      }
    }
  });

  // Rebuild body with only the keepers, wrapping each .slide in a frame.
  doc.body.innerHTML = "";
  for (const el of keepers) {
    if (el.tagName === "SECTION" && el.classList.contains("slide")) {
      const wrapper = doc.createElement("div");
      wrapper.className = "_dc_frame";
      wrapper.appendChild(el);
      doc.body.appendChild(wrapper);
    } else {
      doc.body.appendChild(el);
    }
  }
  return doc.body.innerHTML;
}

const FRAME_CSS = `
  ._dc_frame {
    display: block;
    width: 100%;
    max-width: ${INTRINSIC_W}px;
    aspect-ratio: ${INTRINSIC_W} / ${INTRINSIC_H};
    position: relative;
    overflow: hidden;
    border-radius: 8px;
    box-shadow: 0 12px 36px -16px rgba(0, 0, 0, 0.2);
    container-type: inline-size;
    background: #ffffff;
  }
  ._dc_frame > section.slide {
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    width: ${INTRINSIC_W}px !important;
    height: ${INTRINSIC_H}px !important;
    transform: scale(calc(100cqw / ${INTRINSIC_W}px));
    transform-origin: top left !important;
  }
  aside.speaker-notes {
    max-width: ${INTRINSIC_W}px;
    padding: 12px 20px;
    color: #555;
    font-size: 14px;
    line-height: 1.6;
    background: #fff;
    border-left: 3px solid #3d3afa;
    border-radius: 4px;
  }
  aside.speaker-notes[hidden] { display: block; opacity: 0.85; }
`;

export function splitDeckIntoSlides(deckHtml: string): SplitDeck {
  if (typeof window === "undefined") return { globalStyle: "", slides: [] };
  const doc = new DOMParser().parseFromString(
    `<!doctype html><html><body>${deckHtml}</body></html>`,
    "text/html"
  );
  const styleEl = doc.body.querySelector("style");
  const globalStyle = styleEl?.outerHTML ?? "";
  const slides = Array.from(
    doc.body.querySelectorAll("section.slide")
  ).map((s) => s.outerHTML);
  return { globalStyle, slides };
}

/**
 * Build an HTML document for a single slide filling the viewport 1:1.
 * Used in Present mode where the iframe is already sized to the 16:9 window.
 */
export function buildSlideDocument(slideHtml: string, globalStyle: string): string {
  return `<!doctype html><html><head><meta charset="utf-8">${globalStyle}<style>
    html, body { margin: 0; padding: 0; background: #000; width: 100%; height: 100%; overflow: hidden; }
    body { container-type: size; }
    section.slide {
      position: absolute !important;
      top: 0 !important; left: 0 !important;
      width: ${INTRINSIC_W}px !important;
      height: ${INTRINSIC_H}px !important;
      transform-origin: top left !important;
      transform: scale(min(calc(100cqw / ${INTRINSIC_W}px), calc(100cqh / ${INTRINSIC_H}px)));
    }
  </style></head><body>${slideHtml}</body></html>`;
}

/**
 * Build the scrollable multi-slide preview document used in the workspace.
 * Each .slide is wrapped in a container-query frame that scales it to fit
 * whatever width the iframe is currently given.
 */
export function buildDeckDocument(deckHtml: string): string {
  const wrapped = wrapSlides(deckHtml);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html, body { margin: 0; padding: 0; background: #f5f1ea; }
    body {
      padding: 24px;
      max-width: ${INTRINSIC_W}px;
      margin: 0 auto;
      box-sizing: border-box;
    }
    ._dc_frame + ._dc_frame { margin-top: 24px; }
    ${FRAME_CSS}
  </style></head><body>${wrapped}</body></html>`;
}
