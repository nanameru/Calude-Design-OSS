# Claude Design OSS

**An open-source, self-hosted clone of [claude.ai/design](https://claude.ai/design) (Anthropic Labs' Research Preview).**

Describe what you want in plain English, Claude generates a multi-slide HTML deck, it renders live in a sandbox preview, and one click exports it as a **fully editable PowerPoint file** via the [html2pptx.app](https://html2pptx.app) API — not a screenshot. Text is editable, shapes are vector, layouts are preserved.

<p>
  <img src="https://img.shields.io/badge/license-MIT-black" alt="MIT" />
  <img src="https://img.shields.io/badge/Next.js-15-black" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/Bring-Your-Own-Keys-cd5a3a" alt="BYOK" />
</p>

## Why this exists

claude.ai/design is closed preview. This project is:

- **Self-hostable** — `git clone`, `npm run dev`, done. No hosted backend, no auth, no DB.
- **Bring-your-own-keys (BYOK)** — your Anthropic + html2pptx.app keys never leave your browser except to talk to those two APIs.
- **Model-agnostic** — Claude by default, any OpenAI-compatible endpoint (OpenRouter, Together, vLLM, local llama.cpp) as a swap.
- **A canonical html2pptx.app integration example** — the PPTX pipeline is exactly what the docs describe: async job → poll → signed-URL download.

## Features

- New project popup with **Prototype** and **Slide deck** modes (wireframe / high-fidelity)
- **Chat with Claude** (non-streaming) — Claude emits a `<deck-stage>…</deck-stage>` HTML block that renders in the preview
- **Live preview** in a sandboxed iframe (no script execution, even if the model tries)
- **Export as PPTX** — fully editable PowerPoint via html2pptx.app
- **Present mode** — full-screen, `←/→` nav, `R` to reset, `⌘P` to save as PDF
- **Toolbar** — Tweaks (one-click refinement prompts), Edit (raw HTML editor), Zoom, Present
- **Design systems** — define brand colors, fonts, tone; they're injected into every generation
- **Examples gallery** — curated prompts inspired by the original app (Text particle effects, Organic loaders, Board deck, etc.)
- **Import** — drag-drop or pick `.html`, `.md`, `.txt` to seed a deck from existing content
- **IndexedDB persistence** — your projects survive reloads, live only in your browser

## Quick start

```bash
git clone https://github.com/YOUR_ORG/claude-design-oss.git
cd claude-design-oss
npm install
npm run dev
```

Open `http://localhost:3000`, go to **Settings**, paste your keys:

1. **Anthropic API key** — get one at [console.anthropic.com](https://console.anthropic.com/settings/keys)
2. **html2pptx.app API key** — create at [html2pptx.app](https://html2pptx.app) (Free Preview tier works)

That's it. Create a project, prompt Claude, export to PPTX.

### Alternative: `.env.local` fallback

Prefer to set keys once per machine instead of pasting in Settings every time? Drop them in `.env.local`:

```bash
DECKCRAFT_ANTHROPIC_API_KEY=sk-ant-…
DECKCRAFT_HTML2PPTX_API_KEY=sk_live_…
# Optional, for OpenAI-compatible mode:
DECKCRAFT_OPENAI_API_KEY=sk-…
```

The server routes use this as a fallback when Settings is empty. **Why the `DECKCRAFT_` prefix?** Tools like Claude Code and the Anthropic CLI often pre-set `ANTHROPIC_API_KEY=""` in your shell, and Next.js won't override an already-set env var from `.env.local`. The prefix avoids the collision. Plain `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `HTML2PPTX_API_KEY` still work as a secondary fallback if they're non-empty.

## How it works

```
┌────────────────────────────────────────────────────┐
│  Next.js App (localhost:3000)                      │
│                                                    │
│  UI (client)                                       │
│   ├── Home (NewProjectSheet + Gallery)             │
│   ├── Workspace (ChatPanel + PreviewFrame)         │
│   ├── PresentMode                                  │
│   └── Settings                                     │
│                                                    │
│  IndexedDB (Dexie) — local only                    │
│   ├── projects, messages                           │
│   ├── designSystems                                │
│   └── settings (BYOK keys)                         │
│                                                    │
│  API routes (server-side proxies, zero state)      │
│   ├── POST /api/chat           → Anthropic/OpenAI  │
│   ├── POST /api/export/pptx    → html2pptx create  │
│   └── GET  /api/export/status  → html2pptx poll    │
└────────────────────────────────────────────────────┘
```

**Why proxy instead of calling APIs from the browser?** Anthropic and html2pptx don't return CORS headers for browser fetches. The Next.js API routes are a thin pass-through — they hold no state, no DB, no logs. Your key rides in each request body from IndexedDB.

## The HTML contract

For html2pptx.app to produce a clean, editable PPTX, Claude must generate HTML that follows a strict contract. That contract is enforced in [lib/llm/system-prompt.ts](lib/llm/system-prompt.ts):

- Wrap everything in `<deck-stage>…</deck-stage>`
- One `<section class="slide">` per slide, with explicit inline `width: 1600px; height: 900px`
- Use only supported CSS (flex, grid, gradients, shadows, border-radius, transforms)
- No `<script>`, `<iframe>`, `<form>`, `<a>`, `@keyframes`, `vh/vw`, relative image URLs

Full contract: [html2pptx.app/docs/ja#html-contract](https://html2pptx.app/docs/ja)

## File structure

```
app/
  api/
    chat/route.ts                 # LLM proxy
    export/
      pptx/route.ts               # Create html2pptx job
      status/[jobId]/route.ts     # Poll job status
  project/[id]/page.tsx           # Workspace
  settings/page.tsx               # BYOK config
  page.tsx                        # Home
components/
  home/         NewProjectSheet, Gallery, DesignSystemDialog
  workspace/    ChatPanel, PreviewFrame, Toolbar, PresentMode, EditHtmlDialog, TweaksDialog
  ui/           Button, Input, Dialog, Tabs, Toaster
lib/
  db.ts                           # Dexie schema
  llm/
    system-prompt.ts              # HTML contract enforcement
    extract.ts                    # <deck-stage> parsing, slide counting
  pptx/
    client.ts                     # createJob, pollUntilDone, triggerDownload
  present.ts                      # Split deck into per-slide docs
  examples.ts                     # Seed Examples gallery
```

## Privacy

- All projects, messages, design systems, and API keys live in **your browser's IndexedDB**.
- API routes forward your requests to Anthropic and html2pptx.app and return the response. They persist nothing.
- If you self-host, review `app/api/**/route.ts` — they're small and contain no logging beyond errors.

## Roadmap

- [ ] Real-time streaming generation (incremental preview)
- [ ] `From template` project type (start from a saved deck)
- [ ] Working Draw / Comment toolbar actions
- [ ] MCP server integration (so Claude Code / Cursor can drive this app)
- [ ] Multi-user mode (optional Supabase adapter)

## Contributing

PRs welcome. Keep the BYOK / no-backend invariant unless the contribution is behind a clearly-marked optional adapter.

## License

MIT. See [LICENSE](LICENSE).

## Credits

- Inspired by [claude.ai/design](https://claude.ai/design) by Anthropic Labs
- PPTX export powered by [html2pptx.app](https://html2pptx.app)
- Not affiliated with Anthropic.
