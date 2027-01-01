// Import Airtable code from "@/lib/airtable" only, for example:
//   import { getOrgs, getOrgById } from "@/lib/airtable";
// Everything here is server-only: use it in server components, route handlers and server actions.

export { getOrgs, getMemberOrgs, getOrgById, findMemberOrgByEmail, isOrganizationId, type Org } from "./orgs";
export { createDiagnosticConnectionRequest, createTestConnectionRequest } from "./requests";
export { createProductionConnectionRequest } from "./production-requests";
export { createContactRecord, type ContactRecord } from "./contact";
export { createDataRequestRecord, type DataRequestRecord } from "./data-request";
export { AirtableError } from "./client";
