import "server-only";
import { AirtableError, createRecords } from "./client";
import { contactConnection, contactTable } from "./env";
import { CONTACT_FIELDS } from "./fields";

// Writes one "Contact us" submission to RIL's table. Server only.
// With requests.ts, this is one of the only files that write to Airtable.

/** One "Contact us" submission, already validated by the caller. */
export type ContactRecord = {
  name: string;
  email: string;
  organization: string;
  /** Must match an option of the Section column exactly (typecast is off). */
  need: string;
  message: string;
  /** Language the visitor used on the site: "es", "en" or "pt". */
  language: string;
  /** Which form it came from: "contact" or "data-request". */
  source: string;
};

/**
 * Creates one row and returns its Airtable record ID. On failure the reason is logged on the
 * server (it can name columns or tokens) and the error is rethrown, never shown to the visitor.
 */
export async function createContactRecord(input: ContactRecord): Promise<string> {
  // Same rule as the rest of the app: while developing, writes only happen when you say so,
  // so a wrong .env can't put test rows in RIL's real base. Production always writes.
  if (process.env.NODE_ENV !== "production" && process.env.AIRTABLE_ALLOW_TEST_WRITES !== "true") {
    throw new Error(
      "Test writes are off. Point AIRTABLE_REQUESTS_* at YOUR test base, then set AIRTABLE_ALLOW_TEST_WRITES=true in .env.",
    );
  }
  try {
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
  } catch (error) {
    console.error(
      "Airtable contact write failed:",
      error instanceof AirtableError ? `${error.status} ${error.type}: ${error.message}` : error,
    );
    throw error;
  }
}
