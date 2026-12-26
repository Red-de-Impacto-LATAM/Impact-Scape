import "server-only";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { validateConnectionRequest } from "./connection-request";

const maxBodySize = 16 * 1024;
const submissionIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function readBody(request: Request): Promise<{ input: unknown } | { error: 400 | 413 }> {
  const reader = request.body?.getReader();
  if (!reader) return { error: 400 } as const;

  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return { input: JSON.parse(body + decoder.decode()) as unknown };
      size += value.byteLength;
      if (size > maxBodySize) {
        await reader.cancel();
        return { error: 413 } as const;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return { error: 400 } as const;
  } finally {
    reader.releaseLock();
  }
}

export async function readConnectionRequest(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return { error: 415 } as const;
  }
  if (Number(request.headers.get("content-length")) > maxBodySize) return { error: 413 } as const;

  const body = await readBody(request);
  if ("error" in body) return body;
  const { input } = body;
  if (!input || typeof input !== "object" || Array.isArray(input)) return { error: 400 } as const;

  const data = input as Record<string, unknown>;
  const { language, targetId, submissionId } = data;
  const validated = validateConnectionRequest(data);
  if (typeof targetId !== "string" || typeof language !== "string" || !hasLocale(routing.locales, language) ||
      !validated.ok || typeof submissionId !== "string" || !submissionIdPattern.test(submissionId)) {
    return { error: 400 } as const;
  }

  return { values: validated.values, language, targetId, submissionId: submissionId.toLowerCase() } as const;
}
