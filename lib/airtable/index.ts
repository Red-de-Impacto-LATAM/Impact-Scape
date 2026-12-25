// Import Airtable code from "@/lib/airtable" only, for example:
//   import { getOrgs, getOrgById } from "@/lib/airtable";
// Everything here is server-only: use it in server components, route handlers and server actions.

export { getOrgs, getMemberOrgs, getOrgById, findMemberOrgByEmail, type Org } from "./orgs";
export { createConnectionRequest, type ConnectionRequest } from "./requests";
export { createContactRecord, type ContactRecord } from "./contact";
export { AirtableError } from "./client";
