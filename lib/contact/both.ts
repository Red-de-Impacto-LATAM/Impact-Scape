import "server-only";
import { createContactRecord } from "@/lib/airtable";
import { sendContactEmail } from "./email";
import type { ContactInput } from "./validate";

// RIL's final setup: every message goes to Airtable AND to email.
// It counts as sent if at least one works (RIL still received it); the failure is logged.
export async function sendToBoth(input: ContactInput): Promise<void> {
  const results = await Promise.allSettled([createContactRecord(input), sendContactEmail(input)]);
  const failed = results.filter((r) => r.status === "rejected");
  if (failed.length === results.length) throw new Error("Airtable and email both failed");
  if (failed.length) console.error("Contact: one of two destinations failed", failed);
}
