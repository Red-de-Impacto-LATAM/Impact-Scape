// The ONE place that knows Airtable's column names for the contact form.
// Switching to RIL's real table = edit the right-hand side (the strings) below. Nothing else.

// Currently: RIL's "Getting started" table (Name, Description and Section already exist there;
// Email, Organization, Language and Source are added columns).
export const CONTACT_COLUMNS = {
  name: "Name",
  message: "Description",
  need: "Section",
  email: "Email",
  organization: "Organization",
  language: "Language",
  source: "Source",
} as const;

export type ContactKey = keyof typeof CONTACT_COLUMNS;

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
