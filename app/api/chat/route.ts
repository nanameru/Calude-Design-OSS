import { NextResponse } from "next/server";
import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";
export const maxDuration = 300;

const ContentBlockSchema = z.union([
  z.object({ type: z.literal("text"), text: z.string() }),
  z.object({
    type: z.literal("image"),
    source: z.object({
      type: z.literal("base64"),
      media_type: z.string(),
      data: z.string(),
    }),
  }),
  z.object({
    type: z.literal("document"),
    source: z.object({
      type: z.literal("base64"),
      media_type: z.literal("application/pdf"),
      data: z.string(),
    }),
  }),
]);

const MessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.union([z.string(), z.array(ContentBlockSchema)]),
});

const BodySchema = z.object({
  provider: z.enum(["anthropic", "openai-compat"]),
  model: z.string().min(1),
  apiKey: z.string().default(""),
  baseUrl: z.string().url().optional(),
  systemPrompt: z.string().min(1),
  messages: z.array(MessageSchema).min(1),
  maxTokens: z.number().int().positive().max(64000).default(16000),
  stream: z.boolean().default(false),
});

function missingKeyError(provider: "anthropic" | "openai-compat") {
  return NextResponse.json(
    {
      error: "missing_api_key",
      detail:
        provider === "anthropic"
          ? "No Anthropic key. Set it in Settings or as DECKCRAFT_ANTHROPIC_API_KEY in .env.local."
          : "No API key. Set it in Settings or as DECKCRAFT_OPENAI_API_KEY in .env.local.",
    },
    { status: 401 }
  );
}

function resolveKey(parsed: z.infer<typeof BodySchema>) {
  const envKey =
    parsed.provider === "anthropic"
      ? process.env.DECKCRAFT_ANTHROPIC_API_KEY ||
        process.env.ANTHROPIC_API_KEY
      : process.env.DECKCRAFT_OPENAI_API_KEY ||
        process.env.OPENAI_API_KEY;
  return parsed.apiKey || envKey || "";
}

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = BodySchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "invalid_request", detail: (err as Error).message },
      { status: 400 }
    );
  }

  const apiKey = resolveKey(parsed);
  if (!apiKey) return missingKeyError(parsed.provider);

  // ---------- STREAMING BRANCH (Anthropic only for now) ----------
  if (parsed.stream && parsed.provider === "anthropic") {
    const client = new Anthropic({ apiKey });
    const encoder = new TextEncoder();

    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (obj: unknown) =>
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(obj)}\n\n`)
          );

        try {
          const stream = await client.messages.stream({
            model: parsed.model,
            max_tokens: parsed.maxTokens,
            system: parsed.systemPrompt,
            messages: parsed.messages.map((m) => ({
              role: m.role,
              content: m.content,
            })) as Anthropic.MessageParam[],
          });

          for await (const event of stream) {
            if (
              event.type === "content_block_delta" &&
              event.delta.type === "text_delta"
            ) {
              send({ type: "text", text: event.delta.text });
            }
          }

          const finalMessage = await stream.finalMessage();
          send({
            type: "done",
            stopReason: finalMessage.stop_reason,
          });
        } catch (err) {
          const detail = err instanceof Error ? err.message : String(err);
          send({ type: "error", detail });
        } finally {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      },
    });

    return new Response(body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  }

  // ---------- NON-STREAMING BRANCH (legacy + openai-compat) ----------
  try {
    if (parsed.provider === "anthropic") {
      const client = new Anthropic({ apiKey });
      const resp = await client.messages.create({
        model: parsed.model,
        max_tokens: parsed.maxTokens,
        system: parsed.systemPrompt,
        messages: parsed.messages.map((m) => ({
          role: m.role,
          content: m.content,
        })) as Anthropic.MessageParam[],
      });
      const text = resp.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n");
      return NextResponse.json({ text });
    }

    const base = parsed.baseUrl ?? "https://api.openai.com/v1";
    const resp = await fetch(`${base.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: parsed.model,
        max_tokens: parsed.maxTokens,
        messages: [
          { role: "system", content: parsed.systemPrompt },
          ...parsed.messages,
        ],
      }),
    });
    if (!resp.ok) {
      const detail = await resp.text();
      return NextResponse.json(
        { error: "upstream_error", status: resp.status, detail },
        { status: 502 }
      );
    }
    const json = (await resp.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content ?? "";
    return NextResponse.json({ text });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "llm_error", detail: message },
      { status: 500 }
    );
  }
}
