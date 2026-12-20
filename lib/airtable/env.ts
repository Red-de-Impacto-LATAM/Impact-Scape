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

/**
 * Finds an Airtable ID (app..., tbl..., viw...) in a value that may be a bare ID or a pasted
 * URL path like "appXXXX/tblXXXX/viwXXXX", so copying from the browser address bar just works.
 */
function airtableId(name: string, prefix: "app" | "tbl"): string {
  const raw = required(name);
  const match = raw.match(new RegExp(`${prefix}[A-Za-z0-9]{14}`));
  if (!match) {
    throw new Error(`${name} must contain an Airtable ${prefix}... ID (copy it from the Airtable URL: airtable.com/appXXXX/tblXXXX/...).`);
  }
  return match[0];
}

/**
 * Contact form submissions. Read AND write, so it uses the full token (not the read-only one).
 * Same variables as the mapping base: to send submissions to RIL's table, change the values in
 * .env / Vercel only. Careful: AIRTABLE_MAPPING_TABLE is then the contact table, not the orgs table.
 */
export function contactConnection(): AirtableConnection {
  return {
    baseId: airtableId("AIRTABLE_MAPPING_BASE_ID", "app"),
    token: required("AIRTABLE_MAPPING_TOKEN"),
  };
}

/** ID of the table contact submissions are written to (tblXXXXXXXXXXXXXX, from the Airtable URL). */
export function contactTable(): string {
  return airtableId("AIRTABLE_MAPPING_TABLE", "tbl");
}
