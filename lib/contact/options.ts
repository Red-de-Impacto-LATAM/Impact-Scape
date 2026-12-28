// The choices a visitor can pick on the contact form. No Airtable code here, so the form (a client
// component) can import it. Column names live in lib/airtable/fields.ts (CONTACT_FIELDS).

// What the visitor needs. Key = id used in messages/*.json (Contact.needs.<key>) for the label.
// Value = what is stored in the single-select column; it must match the Airtable option exactly
// (Airtable rejects unknown options) and stays in English whatever language the form is in.
export const NEEDS = {
  investment: "Investment opportunities",
  dataset: "Full ecosystem dataset",
  report: "Custom report",
  services: "Use RIL services",
  other: "Something else",
} as const;

export type NeedKey = keyof typeof NEEDS;
export type Need = (typeof NEEDS)[NeedKey];
export const NEED_OPTIONS = Object.values(NEEDS) as Need[];

// Values stored in the "Source" single-select (which form the record came from).
export const SOURCES = ["contact", "data-request"] as const;
export type Source = (typeof SOURCES)[number];
