import "server-only";
import type { AirtableConnection } from "./client";

// Reads the Airtable settings from environment variables (.env locally, Vercel settings online).
// Tokens never leave the server: this file imports "server-only", so using it in a client
// component fails the build.

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Copy .env.example to .env and fill it in (ask in Slack).`);
  }
  return value;
}

/** Mapping base (the orgs), for READS. Uses the read-only token when it is set, so a bug in read code can't change RIL's data. */
export function mappingReadConnection(): AirtableConnection {
  return {
    baseId: required("AIRTABLE_MAPPING_BASE_ID"),
    token: process.env.AIRTABLE_MAPPING_READ_TOKEN || required("AIRTABLE_MAPPING_TOKEN"),
  };
}

/** Login table may live in a separate test base; otherwise reuse the mapping base credentials. */
export function membersReadConnection(): AirtableConnection {
  const baseId = process.env.AIRTABLE_MEMBERS_BASE_ID || process.env.AIRTABLE_MAPPING_BASE_ID;
  const token = process.env.AIRTABLE_MEMBERS_READ_TOKEN || process.env.AIRTABLE_MEMBERS_TOKEN || process.env.AIRTABLE_MAPPING_READ_TOKEN || process.env.AIRTABLE_MAPPING_TOKEN;
  if (!baseId) throw new Error("Missing AIRTABLE_MEMBERS_BASE_ID (or AIRTABLE_MAPPING_BASE_ID).");
  if (!token) throw new Error("Missing Airtable member read token.");
  return { baseId, token };
}

/** Name or ID (tblXXXXXXXXXXXXXX) of the orgs table in the mapping base. */
export function mappingTable(): string {
  return required("AIRTABLE_MAPPING_TABLE");
}

/** Login table can be separate from the ecosystem mapping table. */
export function membersTable(): string {
  return process.env.AIRTABLE_MEMBERS_TABLE || process.env.AIRTABLE_TABLE_NAME || mappingTable();
}

/** Optional view in the orgs table. When set, only orgs in that view are read (same filters and order as in Airtable). */
export function mappingView(): string | undefined {
  return process.env.AIRTABLE_MAPPING_VIEW || undefined;
}

/** Requests base (member connection requests). Read and write. */
export function requestsConnection(): AirtableConnection {
  return {
    baseId: required("AIRTABLE_REQUESTS_BASE_ID"),
    token: required("AIRTABLE_REQUESTS_TOKEN"),
  };
}

/** Name or ID of the table connection requests are written to. Defaults to the template's "Tasks". */
export function requestsTable(): string {
  return process.env.AIRTABLE_REQUESTS_TABLE || "Tasks";
}
