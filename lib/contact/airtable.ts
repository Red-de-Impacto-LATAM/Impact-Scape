import "server-only";
import { createContactRecord } from "@/lib/airtable";
import type { ContactInput } from "./validate";

// Hands a validated submission to the Airtable writer. This is the one place that turns the
// form's input into an Airtable record, so lib/airtable never has to know about the forms.
export async function saveToAirtable(input: ContactInput): Promise<string> {
  // Data requests are saved in Step 3 of the build (columns + mapping); until then they fail
  // loudly instead of writing a half-empty row.
  if (input.source !== "contact") throw new Error("Data requests are not saved to Airtable yet");
  return createContactRecord(input);
}
