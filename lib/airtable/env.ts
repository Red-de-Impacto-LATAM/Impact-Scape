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

/** Name or ID (tblXXXXXXXXXXXXXX) of the orgs table in the mapping base. */
export function mappingTable(): string {
  return required("AIRTABLE_MAPPING_TABLE");
}

/** Optional view in the orgs table. When set, only orgs in that view are read (same filters and order as in Airtable). */
export function mappingView(): string | undefined {
  return process.env.AIRTABLE_MAPPING_VIEW || undefined;
}

/** Requests base for the local Airtable diagnostic. Read and write. */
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

/** Dedicated local connection. The allowlist prevents a misconfigured write to another base. */
export function testRequestsDestination() {
  const baseId = process.env.AIRTABLE_CONNECTION_TEST_BASE_ID;
  const table = process.env.AIRTABLE_CONNECTION_TEST_TABLE_ID;
  const token = process.env.AIRTABLE_CONNECTION_TEST_TOKEN?.trim();
  if (process.env.NODE_ENV !== "development" || process.env.CONNECTION_REQUEST_TEST_ENABLED !== "true" ||
      baseId !== "appL32uTNN3QQTPVe" || table !== "tblS9TNBy9FLN8vz7" || !token) {
    return null;
  }

  return { connection: { baseId, token }, table };
}
