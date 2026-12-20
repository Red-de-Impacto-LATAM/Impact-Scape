import "server-only";
import { createRecords } from "./client";
import { contactConnection, contactTable } from "./env";
import { CONTACT_FIELDS } from "./fields";
import type { ContactInput } from "@/lib/contact/validate";

// Writes one "Contact us" submission to RIL's table. Server only.
// With requests.ts, this is one of the only files that write to Airtable.

/** Creates one row and returns its Airtable record ID. */
export async function createContactRecord(input: ContactInput): Promise<string> {
  const [record] = await createRecords(contactConnection(), contactTable(), [
    {
      [CONTACT_FIELDS.name]: input.name,
      [CONTACT_FIELDS.email]: input.email,
      [CONTACT_FIELDS.organization]: input.organization,
      [CONTACT_FIELDS.need]: input.need,
      [CONTACT_FIELDS.message]: input.message,
      [CONTACT_FIELDS.language]: input.language,
      [CONTACT_FIELDS.source]: input.source,
    },
  ]);
  return record.id;
}
