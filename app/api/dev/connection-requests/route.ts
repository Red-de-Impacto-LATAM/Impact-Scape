import { createHash } from "node:crypto";
import { AirtableError, createTestConnectionRequest } from "@/lib/airtable";
import { readConnectionRequest } from "@/lib/connection-request-body";
import { getConnectionRequestTestProfile } from "@/lib/connection-request-test";
import { ConnectionRequest as englishLabels } from "@/messages/en.json";

const submissionLifetime = 10 * 60 * 1000;
const maxSubmissions = 256;

type SaveStatus = 201 | 502 | 503;

// Track repeat submissions in this local server process without keeping their form contents.
const submissions = new Map<string, { fingerprint: string; result: Promise<SaveStatus>; expiresAt: number }>();

export async function POST(request: Request) {
  const host = request.headers.get("host");
  const profile = getConnectionRequestTestProfile(host);
  if (!profile) return new Response(null, { status: 404 });
  if (request.headers.get("origin") !== "http://" + host) {
    return new Response(null, { status: 403 });
  }
  const body = await readConnectionRequest(request);
  if ("error" in body) return new Response(null, { status: body.error });
  if (body.targetId !== profile.targetId) return new Response(null, { status: 400 });
  const { language, submissionId: id, values } = body;

  const now = Date.now();
  for (const [id, entry] of submissions) {
    if (entry.expiresAt <= now) submissions.delete(id);
  }

  const fingerprint = createHash("sha256")
    .update(JSON.stringify([profile, language, values]))
    .digest("hex");
  const previous = submissions.get(id);
  if (previous) {
    const status = previous.fingerprint === fingerprint ? await previous.result : 409;
    return new Response(null, { status });
  }
  if (submissions.size >= maxSubmissions) return new Response(null, { status: 429 });

  const save = async (): Promise<SaveStatus> => {
    try {
      const saved = await createTestConnectionRequest({
        ...values,
        requesterOrganization: profile.requesterOrganization,
        targetOrganization: profile.targetOrganization,
        reason: englishLabels.reasons[values.reason],
        meetingTime: englishLabels.meetingTimes[values.meetingTime],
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
