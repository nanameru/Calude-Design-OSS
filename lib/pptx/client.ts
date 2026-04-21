"use client";

export type ExportStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed";

export interface ExportJob {
  jobId: string;
  status: ExportStatus;
  fileName?: string;
  slideCount?: number;
  downloadUrl?: string;
  error?: string;
  message?: string;
  detail?: string;
  title?: string;
}

/** Error thrown by the PPTX client. Carries a machine-readable `code` so the
 *  UI can branch (e.g. show the upgrade CTA for `missing_api_key`). */
export class ExportError extends Error {
  code: string;
  status: number;
  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "ExportError";
    this.code = code;
    this.status = status;
  }
}

export async function createExportJob(args: {
  apiKey: string;
  baseUrl: string;
  fileName: string;
  html: string;
  css?: string;
}): Promise<ExportJob> {
  const resp = await fetch("/api/export/pptx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const json = (await resp.json()) as ExportJob & {
    error?: string;
    detail?: string;
  };
  if (!resp.ok) {
    throw new ExportError(
      json.detail ?? json.message ?? json.error ?? `HTTP ${resp.status}`,
      json.error ?? `http_${resp.status}`,
      resp.status
    );
  }
  return json;
}

export async function getExportJob(args: {
  jobId: string;
  apiKey: string;
  baseUrl: string;
}): Promise<ExportJob> {
  const params = new URLSearchParams({
    apiKey: args.apiKey,
    baseUrl: args.baseUrl,
  });
  const resp = await fetch(
    `/api/export/status/${encodeURIComponent(args.jobId)}?${params}`
  );
  const json = (await resp.json()) as ExportJob;
  if (!resp.ok) {
    throw new Error(
      json.detail ?? json.message ?? json.error ?? `HTTP ${resp.status}`
    );
  }
  return json;
}

export async function pollUntilDone(args: {
  jobId: string;
  apiKey: string;
  baseUrl: string;
  onStatus?: (job: ExportJob) => void;
  timeoutMs?: number;
}): Promise<ExportJob> {
  const deadline = Date.now() + (args.timeoutMs ?? 120_000);
  let delay = 2000;
  while (Date.now() < deadline) {
    const job = await getExportJob({
      jobId: args.jobId,
      apiKey: args.apiKey,
      baseUrl: args.baseUrl,
    });
    args.onStatus?.(job);
    if (job.status === "completed" || job.status === "failed") {
      return job;
    }
    await new Promise((r) => setTimeout(r, delay));
    delay = Math.min(delay * 1.3, 5000);
  }
  throw new Error("Export timed out after 2 minutes.");
}

export function triggerDownload(url: string, fileName: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  a.target = "_blank";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
