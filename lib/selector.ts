"use client";

/**
 * Build a stable, human-readable CSS selector path from `el` up to (but not
 * including) `root`. Used to describe which element a user clicked on when
 * sending back to the LLM.
 */
export function buildCssPath(el: Element, root: Element | Document): string {
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node !== root && node.nodeType === 1) {
    const current: Element = node;
    let piece = current.tagName.toLowerCase();
    const parent: HTMLElement | null = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(
        (c: Element) => c.tagName === current.tagName
      );
      if (siblings.length > 1) {
        const idx = siblings.indexOf(current) + 1;
        piece += `:nth-of-type(${idx})`;
      }
    }
    const cls = current.getAttribute("class");
    if (cls) {
      const first = cls.trim().split(/\s+/)[0];
      if (first) piece += `.${first}`;
    }
    parts.unshift(piece);
    node = parent;
  }
  return parts.join(" > ");
}

export function shortTextPreview(el: Element, max = 80): string {
  const text = (el.textContent || "").trim().replace(/\s+/g, " ");
  if (text.length <= max) return text;
  return text.slice(0, max) + "…";
}
