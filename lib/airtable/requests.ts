import "server-only";
import { createRecords } from "./client";
import { requestsConnection, requestsTable } from "./env";
import { REQUEST_FIELDS, REQUEST_STATUS_NEW } from "./fields";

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
