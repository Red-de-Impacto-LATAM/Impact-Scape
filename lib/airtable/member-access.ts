import "server-only";
import { createRecords, formulaString, listRecords, updateRecords } from "./client";
import { memberAccessConnection, memberAccessTable } from "./env";
import { MEMBER_ACCESS_FIELDS as F, MEMBER_ACCESS_STATUS } from "./fields";

export type MemberAccessStatus = "pending" | "approved" | "revoked";

export type MemberAccess = {
  id: string;
  email: string;
  organization: string;
  organizationId: string;
  status: MemberAccessStatus;
  /** Milliseconds since 1970, or null if the person never signed in. */
  lastSignIn: number | null;
};

const STATUS_FROM_AIRTABLE: Record<string, MemberAccessStatus> = {
  [MEMBER_ACCESS_STATUS.pending]: "pending",
  [MEMBER_ACCESS_STATUS.approved]: "approved",
  [MEMBER_ACCESS_STATUS.revoked]: "revoked",
};

/** True once AIRTABLE_MEMBER_ACCESS_TABLE is set. */
export function memberAccessConfigured() {
  return memberAccessTable() !== null;
}

function table() {
  const id = memberAccessTable();
  if (!id) throw new Error("Missing AIRTABLE_MEMBER_ACCESS_TABLE.");
  return id;
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

/**
 * The access row for this email. If there is more than one row (a double click on sign-up),
 * Revoked wins over Approved, and Approved over Pending, so a revoke can't be dodged.
 */
export async function findMemberAccess(email: string): Promise<MemberAccess | null> {
  const wanted = email.trim().toLowerCase();
  const records = await listRecords(memberAccessConnection(), table(), {
    fields: Object.values(F),
    filterByFormula: `LOWER(TRIM({${F.email}})) = ${formulaString(wanted)}`,
  });

  const rows: MemberAccess[] = records.map((record) => {
    const lastSignIn = Date.parse(text(record.fields[F.lastSignIn]));
    return {
      id: record.id,
      email: text(record.fields[F.email]).trim().toLowerCase(),
      organization: text(record.fields[F.organization]),
      organizationId: text(record.fields[F.organizationId]),
      // An empty or unknown status counts as Pending: nobody gets in without RIL choosing Approved.
      status: STATUS_FROM_AIRTABLE[text(record.fields[F.status])] ?? "pending",
      lastSignIn: Number.isNaN(lastSignIn) ? null : lastSignIn,
    };
  });
  const rank = { revoked: 0, approved: 1, pending: 2 } as const;
  return rows.sort((a, b) => rank[a.status] - rank[b.status])[0] ?? null;
}

/** Adds a Pending row for a first sign-up. */
export async function createPendingMemberAccess(input: {
  email: string;
  organization: string;
  organizationId: string;
  language: string;
}): Promise<void> {
  await createRecords(memberAccessConnection(), table(), [{
    [F.email]: input.email,
    [F.organization]: input.organization,
    [F.organizationId]: input.organizationId,
    [F.status]: MEMBER_ACCESS_STATUS.pending,
    [F.language]: input.language,
  }]);
}

/** Saves when a sign-in link was used. Older links stop working after this. */
export async function markMemberSignedIn(id: string, at: number): Promise<void> {
  await updateRecords(memberAccessConnection(), table(), [{ id, fields: { [F.lastSignIn]: new Date(at).toISOString() } }]);
}

/** Link RIL can click to open the table, for the approval email. */
export function memberAccessTableUrl(): string | null {
  const id = memberAccessTable();
  const base = process.env.AIRTABLE_REQUESTS_BASE_ID?.match(/app[A-Za-z0-9]{14}/)?.[0];
  return id && base ? `https://airtable.com/${base}/${id}` : null;
}
