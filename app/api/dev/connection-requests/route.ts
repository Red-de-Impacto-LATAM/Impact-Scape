import { createHash } from "node:crypto";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { AirtableError, createTestConnectionRequest } from "@/lib/airtable";
import { validateConnectionRequest } from "@/lib/connection-request";
import { getConnectionRequestTestProfile } from "@/lib/connection-request-test";

const maxBodySize = 16 * 1024;
const submissionLifetime = 10 * 60 * 1000;
const maxSubmissions = 256;
const submissionIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type SaveStatus = 201 | 502 | 503;

// Track repeat submissions in this local server process without keeping their form contents.
const submissions = new Map<string, { fingerprint: string; result: Promise<SaveStatus>; expiresAt: number }>();

async function readBody(request: Request) {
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

export async function POST(request: Request) {
  const host = request.headers.get("host");
  const profile = getConnectionRequestTestProfile(host);
  if (!profile) return new Response(null, { status: 404 });
  if (request.headers.get("origin") !== "http://" + host) {
    return new Response(null, { status: 403 });
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return new Response(null, { status: 415 });
  }
  if (Number(request.headers.get("content-length")) > maxBodySize) {
    return new Response(null, { status: 413 });
  }

  const body = await readBody(request);
  if ("error" in body) return new Response(null, { status: body.error });
  const { input } = body;
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return new Response(null, { status: 400 });
  }
  const data = input as Record<string, unknown>;
  const { language, targetId, submissionId } = data;
  const validated = validateConnectionRequest(data);
  if (targetId !== profile.targetId || typeof language !== "string" ||
      !hasLocale(routing.locales, language) || !validated.ok ||
      typeof submissionId !== "string" || !submissionIdPattern.test(submissionId)) {
    return new Response(null, { status: 400 });
  }

  const now = Date.now();
  for (const [id, entry] of submissions) {
    if (entry.expiresAt <= now) submissions.delete(id);
  }

  const id = submissionId.toLowerCase();
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([profile, language, validated.values]))
    .digest("hex");
  const previous = submissions.get(id);
  if (previous) {
    const status = previous.fingerprint === fingerprint ? await previous.result : 409;
    return new Response(null, { status });
  }
  if (submissions.size >= maxSubmissions) return new Response(null, { status: 429 });

  const save = async (): Promise<SaveStatus> => {
    try {
      const t = await getTranslations({ locale: "en", namespace: "ConnectionRequest" });
      const saved = await createTestConnectionRequest({
        ...validated.values,
        requesterOrganization: profile.requesterOrganization,
        targetOrganization: profile.targetOrganization,
        reason: t("reasons." + validated.values.reason),
        meetingTime: t("meetingTimes." + validated.values.meetingTime),
        language,
      });
      return saved ? 201 : 503;
    } catch (error) {
      // An explicit rejection can be retried. A timeout or server failure may have saved a row.
      if (error instanceof AirtableError && error.status >= 400 && error.status < 500 && error.status !== 408) {
        return 503;
      }
      return 502;
    }
  };

  const result = save();
  const entry = { fingerprint, result, expiresAt: Infinity };
  submissions.set(id, entry);
  const status = await result;
  if (status === 503) {
    submissions.delete(id);
  } else {
    entry.expiresAt = Date.now() + submissionLifetime;
  }
  return new Response(null, { status });
}
