import "server-only";
import { config } from "@/lib/config";
import { formulaString, listRecords } from "@/lib/airtable/client";
import { membersReadConnection, membersTable } from "@/lib/airtable/env";
import type { Member } from "./types";

function textValues(value: unknown): string[] {
  const values = Array.isArray(value) ? value : [value];
  return values.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean);
}

/** Reads the dedicated email/member checkbox table. Email is exact-matched after Airtable narrows candidates. */
export async function findAirtableMemberByEmail(email: string): Promise<Member | null> {
  const wanted = email.trim().toLowerCase();
  const emailField = config.memberAirtable.emailField;
  const memberField = config.memberAirtable.memberField;
  const records = await listRecords(membersReadConnection(), membersTable(), {
    fields: [emailField, memberField],
    filterByFormula: `FIND(${formulaString(wanted)}, LOWER(ARRAYJOIN({${emailField}}, ",")))`,
  });
  const record = records.find((item) => textValues(item.fields[emailField]).some((value) =>
    value.split(/[,;\s]+/).some((part) => part.toLowerCase() === wanted),
  ));
  if (!record) return null;
  return {
    id: record.id,
    // The test Members table has no name column; email identifies the member in RIL notifications.
    name: wanted,
    email: wanted,
    isMember: record.fields[memberField] === true,
  };
}
