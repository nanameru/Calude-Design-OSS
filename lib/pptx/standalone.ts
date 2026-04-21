"use client";

/**
 * Produce a standalone, self-contained HTML document string from a deck
 * fragment. Wraps each .slide in a container-query frame so the 1600x900
 * intrinsic size scales down to fit narrower screens.
 */
export function buildStandaloneHtml(deckHtml: string, title: string): string {
  const safeTitle = (title || "deck").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const wrapped = wrapForStandalone(deckHtml);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300..900&family=Fraunces:opsz,wght@9..144,300..900&family=Noto+Sans+JP:wght@300..900&family=Noto+Serif+JP:wght@300..900&family=JetBrains+Mono:wght@400..800&display=swap" rel="stylesheet">
<style>
  :root { color-scheme: light; }
  html, body { margin: 0; padding: 0; background: #f5f1ea; font-family: Inter, "Noto Sans JP", system-ui, sans-serif; }
  body {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
    padding: 24px;
  }
  ._dc_frame {
    width: 100%;
    max-width: 1600px;
    aspect-ratio: 1600 / 900;
    position: relative;
    overflow: hidden;
    border-radius: 8px;
    box-shadow: 0 12px 36px -16px rgba(0, 0, 0, 0.2);
    container-type: inline-size;
    flex-shrink: 0;
    background: #fff;
  }
  ._dc_frame > section.slide {
    position: absolute !important;
    top: 0 !important; left: 0 !important;
    width: 1600px !important;
    height: 900px !important;
    transform-origin: top left !important;
    transform: scale(calc(100cqw / 1600px));
  }
  aside.speaker-notes {
    max-width: 1600px;
    padding: 12px 20px;
    color: #555;
    font-size: 14px;
    line-height: 1.6;
    background: #fff;
    border-left: 3px solid #3d3afa;
    border-radius: 4px;
  }
  aside.speaker-notes[hidden] { display: block; opacity: 0.85; }
</style>
</head>
<body>
${wrapped}
</body>
</html>
`;
}

function wrapForStandalone(deckHtml: string): string {
  if (typeof window === "undefined") return deckHtml;
  const doc = new DOMParser().parseFromString(
    `<!doctype html><html><body>${deckHtml}</body></html>`,
    "text/html"
  );
  const slides = Array.from(doc.querySelectorAll("section.slide"));
  for (const slide of slides) {
    const wrapper = doc.createElement("div");
    wrapper.className = "_dc_frame";
    slide.parentNode?.insertBefore(wrapper, slide);
    wrapper.appendChild(slide);
  }
  return doc.body.innerHTML;
}
