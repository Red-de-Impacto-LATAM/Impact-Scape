import "server-only";
import type { AirtableConnection } from "./client";

// Reads the Airtable settings from environment variables (.env locally, Vercel settings online).
// Tokens never leave the server: this file imports "server-only", so using it in a client
// component fails the build.

export class MissingAirtableSettingError extends Error {
  constructor(name: string) {
    super(`Missing ${name}. Copy .env.example to .env and fill it in (ask in Slack).`);
  }
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new MissingAirtableSettingError(name);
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

/** Requests base for reads from the local Airtable diagnostic. */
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

const baseIdPattern = /^app[a-zA-Z0-9]{14}$/;

function localWriteConnection(baseIdSetting: string | undefined, tokenSetting: string | undefined): AirtableConnection | null {
  const baseId = baseIdSetting?.trim();
  const token = tokenSetting?.trim();
  const protectedIds = process.env.AIRTABLE_PROTECTED_RIL_BASE_IDS?.split(",").map((id) => id.trim());
  if (!baseId || !baseIdPattern.test(baseId) || !token || !/^[!-~]+$/.test(token) ||
      !protectedIds?.length || protectedIds.some((id) => !baseIdPattern.test(id))) {
    return null;
  }

  // Protect known project destinations even if they are missing from the separately maintained list.
  const projectBaseIds = [...protectedIds, process.env.AIRTABLE_MAPPING_BASE_ID, process.env.AIRTABLE_CONNECTION_REQUESTS_BASE_ID];
  if (projectBaseIds.some((id) => id?.trim().toLowerCase() === baseId.toLowerCase())) return null;
  return { baseId, token };
}

/** Dedicated local form test destination. */
export function testRequestsDestination() {
  if (process.env.NODE_ENV !== "development" || process.env.CONNECTION_REQUEST_TEST_ENABLED !== "true") return null;
  const table = process.env.AIRTABLE_CONNECTION_TEST_TABLE_ID?.trim();
  if (!table || !/^tbl[a-zA-Z0-9]{14}$/.test(table)) return null;

  const connection = localWriteConnection(process.env.AIRTABLE_CONNECTION_TEST_BASE_ID, process.env.AIRTABLE_CONNECTION_TEST_TOKEN);
  return connection ? { connection, table } : null;
}

/** Sample Tasks table used by the diagnostic write check. */
export function diagnosticWriteDestination() {
  if (process.env.NODE_ENV !== "development" || process.env.AIRTABLE_ALLOW_TEST_WRITES !== "true") return null;
  const table = requestsTable().trim();
  if (!table || table === "." || table === "..") return null;

  const connection = localWriteConnection(process.env.AIRTABLE_REQUESTS_BASE_ID, process.env.AIRTABLE_REQUESTS_TOKEN);
  return connection ? { connection, table } : null;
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
 * Contact uses the requests settings shared with the diagnostic. Development writes require
 * explicit opt-in and use the same protected-base check as the other local writers.
 */
export function contactConnection(): AirtableConnection {
  const production = process.env.NODE_ENV === "production";
  if (!production && (process.env.NODE_ENV !== "development" || process.env.AIRTABLE_ALLOW_TEST_WRITES !== "true")) {
    throw new Error("Contact test writes are off. Configure your test base and enable AIRTABLE_ALLOW_TEST_WRITES in development.");
  }

  const baseId = airtableId("AIRTABLE_REQUESTS_BASE_ID", "app");
  const token = required("AIRTABLE_REQUESTS_TOKEN");
  if (production) return { baseId, token };

  const connection = localWriteConnection(baseId, token);
  if (!connection) throw new Error("Contact test write blocked. Check the test destination and protected base list.");
  return connection;
}

/** ID of the table in the requests base that contact submissions are written to (tblXXXXXXXXXXXXXX). */
export function contactTable(): string {
  return airtableId("AIRTABLE_REQUESTS_CONTACT_TABLE", "tbl");
}

/** Optional separate table for data requests. Unset = they go to the contact table (see createDataRequestRecord). */
export function dataRequestTable(): string | null {
  return process.env.AIRTABLE_REQUESTS_DATA_TABLE?.trim() ? airtableId("AIRTABLE_REQUESTS_DATA_TABLE", "tbl") : null;
}

/**
 * Member access table (who may sign in). It lives in the requests base, next to the contact table,
 * so it uses the same base ID and token. Same safety rule as contact: in development, reads and
 * writes only go to your own test base, never to RIL's.
 */
export function memberAccessConnection(): AirtableConnection {
  const production = process.env.NODE_ENV === "production";
  if (!production && (process.env.NODE_ENV !== "development" || process.env.AIRTABLE_ALLOW_TEST_WRITES !== "true")) {
    throw new Error("Member access test writes are off. Point AIRTABLE_REQUESTS_* at your own test base and set AIRTABLE_ALLOW_TEST_WRITES=true.");
  }

  const baseId = airtableId("AIRTABLE_REQUESTS_BASE_ID", "app");
  const token = required("AIRTABLE_REQUESTS_TOKEN");
  if (production) return { baseId, token };

  const connection = localWriteConnection(baseId, token);
  if (!connection) throw new Error("Member access test write blocked. Check the test destination and protected base list.");
  return connection;
}

/** ID of the Member access table (tblXXXXXXXXXXXXXX), or null when it isn't set up yet. */
export function memberAccessTable(): string | null {
  return process.env.AIRTABLE_MEMBER_ACCESS_TABLE ? airtableId("AIRTABLE_MEMBER_ACCESS_TABLE", "tbl") : null;
}
