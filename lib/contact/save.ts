import "server-only";
import { createContactRecord, AirtableError } from "@/lib/airtable";
import type { ContactInput } from "./validate";

// Saves a submission to Airtable. The reason for a failure is logged on the server only,
// never sent to the visitor.
export async function saveToAirtable(input: ContactInput): Promise<void> {
  try {
    await createContactRecord(input);
  } catch (error) {
    console.error(
      "Airtable contact write failed:",
      error instanceof AirtableError ? `${error.status} ${error.type}: ${error.message}` : error,
    );
    throw error;
  }
}
