import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

const BodySchema = z.object({
  apiKey: z.string().default(""),
  baseUrl: z.string().url().default("https://html2pptx.app"),
  fileName: z.string().default("deck.pptx"),
  html: z.string().min(1),
  css: z.string().optional(),
  autoEmbedFonts: z.boolean().default(true),
});

export async function POST(req: Request) {
  let body;
  try {
    body = BodySchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "invalid_request", detail: (err as Error).message },
      { status: 400 }
    );
  }

  const apiKey = (
    body.apiKey ||
    process.env.DECKCRAFT_HTML2PPTX_API_KEY ||
    process.env.HTML2PPTX_API_KEY ||
    ""
  ).trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "missing_api_key",
        detail:
          "No html2pptx.app key. Set it in Settings or as DECKCRAFT_HTML2PPTX_API_KEY in .env.local.",
      },
      { status: 401 }
    );
  }

  // Reject non-ASCII in the API key up front — Node's HTTP lib rejects
  // non-ASCII header values with a cryptic "Invalid character in header"
  // error, and the user's real issue is a bad key, not a bad header.
  if (!/^[\x20-\x7e]+$/.test(apiKey)) {
    return NextResponse.json(
      {
        error: "invalid_api_key",
        detail:
          "html2pptx.app API key contains non-ASCII characters. Re-copy the key from the dashboard.",
      },
      { status: 400 }
    );
  }

  const endpoint = `${body.baseUrl.replace(/\/+$/, "")}/api/export/jobs`;

  let resp: Response;
  try {
    resp = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        fileName: body.fileName,
        html: body.html,
        css: body.css ?? "",
        autoEmbedFonts: body.autoEmbedFonts,
        responseFormat: "url",
      }),
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error("[/api/export/pptx] upstream fetch error:", detail);
    return NextResponse.json(
      {
        error: "upstream_fetch_failed",
        detail: `Could not reach html2pptx.app: ${detail}`,
      },
      { status: 502 }
    );
  }

  const text = await resp.text();

  if (!resp.ok) {
    // Log upstream body server-side so devs can see what html2pptx actually said.
    console.error(
      `[/api/export/pptx] upstream ${resp.status}:`,
      text.slice(0, 500)
    );
  }

  return new NextResponse(text, {
    status: resp.status,
    headers: { "Content-Type": "application/json" },
  });
}
