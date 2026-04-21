import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await ctx.params;
  const url = new URL(req.url);
  const apiKeyParam = url.searchParams.get("apiKey") ?? "";
  const baseUrl = url.searchParams.get("baseUrl") ?? "https://html2pptx.app";
  const apiKey =
    apiKeyParam ||
    process.env.DECKCRAFT_HTML2PPTX_API_KEY ||
    process.env.HTML2PPTX_API_KEY ||
    "";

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

  const endpoint = `${baseUrl.replace(/\/+$/, "")}/api/export/jobs/${encodeURIComponent(jobId)}`;
  const resp = await fetch(endpoint, {
    method: "GET",
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  const text = await resp.text();
  return new NextResponse(text, {
    status: resp.status,
    headers: { "Content-Type": "application/json" },
  });
}
