import "server-only";
import { AirtableError, createProductionConnectionRequest, findMemberOrgByEmail, getOrgById, isOrganizationId } from "@/lib/airtable";
import { readConnectionRequest } from "./connection-request-body";

type VerifiedSession = { verifiedEmail: string; organizationId: string | null };
type VerifySession = () => Promise<VerifiedSession | null>;

export async function submitConnectionRequest(request: Request, verifySession: VerifySession) {
  if (process.env.CONNECTION_REQUESTS_ENABLED !== "true") return new Response(null, { status: 404 });

  let session;
  try {
    session = await verifySession();
  } catch {
    return new Response(null, { status: 503 });
  }
  if (!session) return new Response(null, { status: 401 });
  if (!session.organizationId || !isOrganizationId(session.organizationId) || !session.verifiedEmail) {
    return new Response(null, { status: 403 });
  }

  const origin = process.env.CONNECTION_REQUESTS_ORIGIN?.trim();
  if (!origin) return new Response(null, { status: 503 });
  if (request.headers.get("origin") !== origin) return new Response(null, { status: 403 });

  const body = await readConnectionRequest(request);
  if ("error" in body) return new Response(null, { status: body.error });
  const { targetId, language, submissionId, values } = body;
  if (!isOrganizationId(targetId)) return new Response(null, { status: 400 });
  if (targetId === session.organizationId) return new Response(null, { status: 403 });

  let requesterOrganization;
  let targetOrganization;
  try {
    // Check current membership and the email-to-organization binding on every submit.
    requesterOrganization = await findMemberOrgByEmail(session.verifiedEmail, session.organizationId);
    if (!requesterOrganization?.name) return new Response(null, { status: 403 });
    targetOrganization = await getOrgById(targetId);
    if (!targetOrganization) return new Response(null, { status: 404 });
  } catch {
    return new Response(null, { status: 503 });
  }

  try {
    const id = await createProductionConnectionRequest({
      ...values, requesterOrganization, targetOrganization, language, submissionId,
    });
    return new Response(null, { status: id ? 201 : 503 });
  } catch (error) {
    // A timeout or server failure can happen after Airtable has created the record.
    const rejected = error instanceof AirtableError && error.status >= 400 && error.status < 500 && error.status !== 408;
    return new Response(null, { status: rejected ? 503 : 502 });
  }
}
