import type { Message } from "@/lib/db";

export interface TextBlock {
  type: "text";
  text: string;
}

export interface ImageBlock {
  type: "image";
  source: {
    type: "base64";
    media_type: string;
    data: string;
  };
}

export interface DocumentBlock {
  type: "document";
  source: {
    type: "base64";
    media_type: "application/pdf";
    data: string;
  };
}

export type ContentBlock = TextBlock | ImageBlock | DocumentBlock;

export interface WireMessage {
  role: "user" | "assistant";
  content: string | ContentBlock[];
}

/** Strip the "data:<mime>;base64," prefix from a data URL. */
function stripDataUrlPrefix(dataUrl: string): string {
  const comma = dataUrl.indexOf(",");
  return comma === -1 ? dataUrl : dataUrl.slice(comma + 1);
}

/**
 * Convert a stored Message into the wire format for the LLM. If the message
 * has attachments (user role only), expand content into an array of blocks.
 */
export function messageToWire(message: Message): WireMessage {
  if (message.role === "assistant") {
    return { role: "assistant", content: message.text };
  }
  const attachments = message.attachments ?? [];
  if (attachments.length === 0) {
    return { role: "user", content: message.text };
  }

  const blocks: ContentBlock[] = attachments.map((a) => {
    const data = stripDataUrlPrefix(a.data);
    if (a.kind === "image") {
      return {
        type: "image",
        source: { type: "base64", media_type: a.mediaType, data },
      };
    }
    return {
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data },
    };
  });

  if (message.text.trim()) {
    blocks.push({ type: "text", text: message.text });
  } else {
    // Anthropic requires non-empty text; provide a soft cue.
    blocks.push({
      type: "text",
      text:
        "The attached reference should guide the design. Use its layout, content, or brand as relevant.",
    });
  }

  return { role: "user", content: blocks };
}
