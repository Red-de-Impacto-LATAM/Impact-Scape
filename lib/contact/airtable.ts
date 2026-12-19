import "server-only";
import { CONTACT_COLUMNS } from "./fields";
import type { ContactInput } from "./validate";

// Writes one record to the contact table. Server only: the token never reaches the browser.
export async function saveToAirtable(input: ContactInput): Promise<void> {
  const baseId = process.env.AIRTABLE_MAPPING_BASE_ID;
  const table = process.env.AIRTABLE_MAPPING_TABLE;
  const token = process.env.AIRTABLE_MAPPING_TOKEN;
  if (!baseId || !table || !token) throw new Error("Airtable contact env vars are missing");

  const fields = {
    [CONTACT_COLUMNS.name]: input.name,
    [CONTACT_COLUMNS.email]: input.email,
    [CONTACT_COLUMNS.organization]: input.organization,
    [CONTACT_COLUMNS.need]: input.need,
    [CONTACT_COLUMNS.message]: input.message,
    [CONTACT_COLUMNS.language]: input.language,
    [CONTACT_COLUMNS.source]: input.source,
  };

  const res = await fetch(
    `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(table)}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ fields }),
      cache: "no-store",
    },
  );
  if (!res.ok) {
    // Log Airtable's reason on the server only (e.g. unknown column), never send it to the visitor.
    console.error("Airtable contact write failed:", res.status, await res.text());
    throw new Error(`Airtable responded ${res.status}`);
  }
}
