"use client";

/**
 * Pre-flight the deck HTML so it conforms to html2pptx.app's contract:
 *   https://html2pptx.app/docs/ja
 *
 * - unwrap our preview-only ._dc_frame / ._dc_selected / ._dc_hover helpers
 * - strip <script>, <iframe>, <object>, <embed>, <form>, <link>, <meta>,
 *   <base>, <canvas>, <video>, <audio>, <foreignObject>, <animate*>, <set>
 * - replace <a href> with <span>, keeping text
 * - strip inline event handlers (onclick, onload, …)
 * - strip vh/vw/vmin/vmax/cqw/cqh units (rewrite to px when possible, else drop)
 * - strip @keyframes / @import rules in <style>
 * - enforce explicit inline width/height on every .slide (defaulted to 1600/900)
 *
 * Returns a string safe to POST as `html` to /api/export/jobs.
 */
export function sanitizeForPptx(deckHtml: string): string {
  if (typeof window === "undefined") return deckHtml;

  const doc = new DOMParser().parseFromString(
    `<!doctype html><html><body>${deckHtml}</body></html>`,
    "text/html"
  );

  // 1) Drop disallowed tags wholesale
  const FORBIDDEN = [
    "script",
    "iframe",
    "object",
    "embed",
    "form",
    "input",
    "button",
    "textarea",
    "select",
    "option",
    "link",
    "meta",
    "base",
    "canvas",
    "video",
    "audio",
    "foreignObject",
    "animate",
    "animateMotion",
    "animateTransform",
    "set",
    "discard",
    "mpath",
  ];
  for (const tag of FORBIDDEN) {
    doc.querySelectorAll(tag).forEach((el) => el.remove());
  }

  // 2) Unwrap <a> into <span> (keep text/children), drop href
  doc.querySelectorAll("a").forEach((a) => {
    const span = doc.createElement("span");
    while (a.firstChild) span.appendChild(a.firstChild);
    // copy safe attrs only
    if (a.hasAttribute("class"))
      span.setAttribute("class", a.getAttribute("class")!);
    if (a.hasAttribute("style"))
      span.setAttribute("style", a.getAttribute("style")!);
    a.replaceWith(span);
  });

  // 3) Unwrap our preview-only ._dc_frame wrappers
  doc.querySelectorAll("._dc_frame").forEach((frame) => {
    const parent = frame.parentNode;
    if (!parent) return;
    while (frame.firstChild) parent.insertBefore(frame.firstChild, frame);
    parent.removeChild(frame);
  });

  // 4) Strip _dc_* helper classes, inline event handlers, JS hrefs, viewport units
  const allElements = doc.body.querySelectorAll("*");
  for (const el of allElements) {
    // classes
    if (el.classList) {
      Array.from(el.classList).forEach((c) => {
        if (c.startsWith("_dc_")) el.classList.remove(c);
      });
      if (el.getAttribute("class") === "") el.removeAttribute("class");
    }
    // attributes
    const names = el.getAttributeNames();
    for (const n of names) {
      if (n.startsWith("on")) el.removeAttribute(n);
      if (n === "href") {
        const v = el.getAttribute(n) || "";
        if (/^(javascript:|data:text\/html)/i.test(v)) el.removeAttribute(n);
      }
      if (n === "src") {
        const v = el.getAttribute(n) || "";
        if (/^javascript:/i.test(v)) el.removeAttribute(n);
      }
    }
    // inline style — drop viewport units
    const style = el.getAttribute("style");
    if (style) {
      const cleaned = scrubStyle(style);
      if (cleaned !== style) el.setAttribute("style", cleaned);
    }
  }

  // 5) Scrub <style> blocks: drop @keyframes, @import, media queries
  doc.querySelectorAll("style").forEach((styleEl, i) => {
    // Collapse multiple <style> blocks into the first one (contract allows
    // at most one global block).
    if (i > 0) {
      styleEl.remove();
      return;
    }
    styleEl.textContent = scrubStylesheet(styleEl.textContent || "");
  });

  // 6) Ensure every .slide has explicit width/height inline.
  doc.querySelectorAll("section.slide").forEach((slide) => {
    const style = slide.getAttribute("style") || "";
    const hasWidth = /(^|;)\s*width\s*:/i.test(style);
    const hasHeight = /(^|;)\s*height\s*:/i.test(style);
    let next = style.trim();
    if (next && !next.endsWith(";")) next += ";";
    if (!hasWidth) next += "width:1600px;";
    if (!hasHeight) next += "height:900px;";
    slide.setAttribute("style", next);
  });

  return doc.body.innerHTML;
}

/** Remove CSS values with disallowed units from a single inline style string. */
function scrubStyle(style: string): string {
  // Split on `;`, drop any declaration containing vh/vw/vmin/vmax/cqw/cqh.
  const parts = style.split(";");
  const kept = parts.filter((decl) => {
    if (!decl.trim()) return false;
    if (/\b\d+(?:\.\d+)?(vh|vw|vmin|vmax|cqw|cqh|cqi|cqb|cqmin|cqmax)\b/.test(decl))
      return false;
    return true;
  });
  return kept.join(";") + (kept.length ? ";" : "");
}

/** Scrub a CSS stylesheet string: drop @keyframes / @media / @container / @import. */
function scrubStylesheet(css: string): string {
  let out = css;
  // Remove @import lines
  out = out.replace(/@import[^;]+;/g, "");
  // Remove @keyframes/@-webkit-keyframes blocks
  out = out.replace(/@(-webkit-)?keyframes\s+[^{]+\{(?:[^{}]|\{[^{}]*\})*\}/g, "");
  // Remove @media / @container blocks (outer block, preserving inner text)
  out = out.replace(/@(media|container|supports)[^{]+\{(?:[^{}]|\{[^{}]*\})*\}/g, "");
  // Remove CSS animation / transition references
  out = out.replace(/\banimation[^;]+;/g, "");
  return out;
}

/**
 * Produce a safe ASCII filename for html2pptx.app. Keeps alphanumerics,
 * dash, underscore, dot. Replaces everything else with '-'. Always ends
 * in .pptx.
 */
export function safePptxFileName(name: string): string {
  const base = (name || "deck")
    .normalize("NFKD")
    .replace(/\.pptx$/i, "")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return (base || "deck") + ".pptx";
}
