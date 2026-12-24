import "server-only";
import type { Locale } from "@/i18n/routing";
import { createRecords } from "./client";
import { requestsConnection, requestsTable, testRequestsDestination } from "./env";
import { REQUEST_FIELDS, REQUEST_STATUS_NEW, TEST_REQUEST_FIELDS, TEST_REQUEST_LANGUAGES, TEST_REQUEST_STATUS_NEW } from "./fields";

// Writes member-to-member connection requests to RIL's requests base. Server only.
// This is the only file that writes to Airtable.

export type ConnectionRequest = {
  requesterName: string;
  requesterEmail: string;
  requesterOrg: { id: string; name: string };
  targetOrg: { id: string; name: string };
  message: string;
  /** Language the requester used on the site: "es", "en" or "pt". */
  language: string;
};

/** Creates one row in the requests table and returns its Airtable record ID. */
export async function createConnectionRequest(request: ConnectionRequest): Promise<string> {
  // Until RIL adds proper columns, everything goes in Task + Description (see fields.ts).
  const description = [
    `Requester: ${request.requesterName} <${request.requesterEmail}>`,
    `From org: ${request.requesterOrg.name} (${request.requesterOrg.id})`,
    `To org: ${request.targetOrg.name} (${request.targetOrg.id})`,
    `Language: ${request.language}`,
    `Submitted: ${new Date().toISOString()}`,
    "",
    request.message,
  ].join("\n");

  const [record] = await createRecords(requestsConnection(), requestsTable(), [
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
