import "server-only";
import type { Locale } from "@/i18n/routing";
import { createRecords } from "./client";
import { diagnosticWriteDestination, testRequestsDestination } from "./env";
import { REQUEST_FIELDS, REQUEST_STATUS_NEW, TEST_REQUEST_FIELDS, TEST_REQUEST_LANGUAGES, TEST_REQUEST_STATUS_NEW } from "./fields";

// Writers used by the local Airtable diagnostic and the loopback form test.

type DiagnosticConnectionRequest = {
  requesterName: string;
  requesterEmail: string;
  requesterOrg: { id: string; name: string };
  targetOrg: { id: string; name: string };
  message: string;
  /** Language the requester used on the site: "es", "en" or "pt". */
  language: string;
};

/** Writes one sample row for the local Airtable diagnostic. */
export async function createDiagnosticConnectionRequest(request: DiagnosticConnectionRequest): Promise<string | null> {
  const destination = diagnosticWriteDestination();
  if (!destination) return null;

  const description = [
    `Requester: ${request.requesterName} <${request.requesterEmail}>`,
    `From org: ${request.requesterOrg.name} (${request.requesterOrg.id})`,
    `To org: ${request.targetOrg.name} (${request.targetOrg.id})`,
    `Language: ${request.language}`,
    `Submitted: ${new Date().toISOString()}`,
    "",
    request.message,
  ].join("\n");

  const [record] = await createRecords(destination.connection, destination.table, [
    {
      [REQUEST_FIELDS.title]: `Connection: ${request.requesterOrg.name} → ${request.targetOrg.name}`,
      [REQUEST_FIELDS.description]: description,
      [REQUEST_FIELDS.status]: REQUEST_STATUS_NEW,
    },
  ]);
  return record.id;
}

type TestConnectionRequest = {
  requesterOrganization: string;
  targetOrganization: string;
  requesterName: string;
  email: string;
  phone: string;
  reason: string;
  meetingTime: string;
  details: string;
  consent: true;
  language: Locale;
};

export async function createTestConnectionRequest(request: TestConnectionRequest): Promise<boolean> {
  const destination = testRequestsDestination();
  if (!destination) return false;

  const [record] = await createRecords(destination.connection, destination.table, [
    {
      [TEST_REQUEST_FIELDS.requesterOrganization]: request.requesterOrganization,
      [TEST_REQUEST_FIELDS.targetOrganization]: request.targetOrganization,
      [TEST_REQUEST_FIELDS.requesterName]: request.requesterName,
      [TEST_REQUEST_FIELDS.email]: request.email,
      ...(request.phone ? { [TEST_REQUEST_FIELDS.phone]: request.phone } : {}),
      [TEST_REQUEST_FIELDS.reason]: request.reason,
      [TEST_REQUEST_FIELDS.meetingTime]: request.meetingTime,
      [TEST_REQUEST_FIELDS.details]: request.details,
      [TEST_REQUEST_FIELDS.consent]: request.consent,
      [TEST_REQUEST_FIELDS.status]: TEST_REQUEST_STATUS_NEW,
      [TEST_REQUEST_FIELDS.language]: TEST_REQUEST_LANGUAGES[request.language],
    },
  ], { maxRetries: 0, signal: AbortSignal.timeout(10_000) });
  if (typeof record?.id !== "string" || !record.id) throw new Error("Airtable did not confirm a created record.");
  return true;
}
