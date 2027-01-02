import "server-only";
import {
  createPendingMemberAccess, findMemberAccess, markMemberSignedIn, memberAccessConfigured, memberAccessTableUrl,
} from "@/lib/airtable";
import type { AccessRow, AccessStatus, AccessStore } from "./types";

class AirtableAccessStore implements AccessStore {
  find(email: string) { return findMemberAccess(email); }
  createPending(input: Parameters<AccessStore["createPending"]>[0]) { return createPendingMemberAccess(input); }
  markSignedIn(id: string, at: number) { return markMemberSignedIn(id, at); }
  adminUrl() { return memberAccessTableUrl(); }
}

// Local development without an Airtable table: rows live in memory and are gone on restart.
// Approve or revoke them at /api/dev/member-access.
const memory = globalThis as unknown as { __memberAccess?: Map<string, AccessRow> };
export const devAccessRows = () => (memory.__memberAccess ??= new Map());

class MemoryAccessStore implements AccessStore {
  async find(email: string) { return devAccessRows().get(email) ?? null; }
  async createPending(input: Parameters<AccessStore["createPending"]>[0]) {
    devAccessRows().set(input.email, { ...input, id: `dev-${devAccessRows().size + 1}`, status: "pending", lastSignIn: null });
  }
  async markSignedIn(id: string, at: number) {
    for (const row of devAccessRows().values()) if (row.id === id) row.lastSignIn = at;
  }
  adminUrl() { return "http://localhost:3000/api/dev/member-access"; }
}

export function usingMemoryAccessStore() {
  return process.env.NODE_ENV === "development" && !memberAccessConfigured();
}

export function accessStore(): AccessStore {
  if (memberAccessConfigured()) return new AirtableAccessStore();
  if (usingMemoryAccessStore()) return new MemoryAccessStore();
  throw new Error("Missing AIRTABLE_MEMBER_ACCESS_TABLE. Member sign-in needs the Member access table.");
}

export function setDevAccessStatus(email: string, status: AccessStatus) {
  const row = devAccessRows().get(email);
  if (row) row.status = status;
  return Boolean(row);
}
