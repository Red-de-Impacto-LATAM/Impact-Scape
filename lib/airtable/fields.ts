import { config } from "@/lib/config";

// The ONE place that knows Airtable's column names (they are in Spanish and long).
// If RIL renames a column in Airtable, change the text on the right here and nothing else.
// Keys on the left are the names we use in our code.

/** Orgs table in the mapping base. */
export const ORG_FIELDS = {
  name: "Nombre de tu organización",
  logo: "Logo de tu organización",
  operatingCountries: "País dónde tiene operaciones tu organización",
  nature: "¿Cuál es la naturaleza de tu organización?",
  stage: "¿En qué etapa se encuentra tu organización?",
  foundedYear: "Año de fundación de la organización",
  city: "Ciudad (Principal)",
  state: "Estado / Provincia (Principal)",
  country: "País (Principal)",
  mainSdg: "¿Cuál es el principal ODS al que le aporta tu organización?",
  secondarySdgs: "¿Cuál es el ODS secundario al que le aporta tu organización? (3 selecciones)",
  audience: "¿A quiénes están dirigidos sus servicios?",
  category: "¿En qué categoría puede encuadrarse tu organización?",
  role: "Rol principal en el ecosistema",
  brochureUrl: "En caso de que cuenten con un folleto comercial, ¿podrías proporcionar el enlace?",
  cohortYear: "Año de cohorte",
  isMember: config.airtable.memberField, // "Miembro"
} as const;

/**
 * Private: used on the server to check who may sign in. Never put these in an Org object,
 * a page, or an API response.
 */
export const ORG_PRIVATE_FIELDS = {
  contactEmails: config.airtable.contactEmailField, // "E-mail (from Contactos)", a lookup, so a list
} as const;

/** Value of the Miembro column for member orgs. */
export const MEMBER_VALUE = config.airtable.memberValue; // "Sí"

/**
 * Connection requests in the requests base. RIL's base uses Airtable's project-tracker template,
 * so requests go in the Tasks table (mapping still to be confirmed with RIL).
 */
export const REQUEST_FIELDS = {
  title: "Task",
  description: "Description",
  status: "Status",
} as const;

/** Status a new request gets. Must be an option that already exists in the Status column. */
export const REQUEST_STATUS_NEW = "To do";

/**
 * "Contact us" form submissions. Currently RIL's "Getting started" table: Name, Description and
 * Section already exist there; Email, Organization, Language and Source are added columns.
 * Pointing the form at another table = change the text on the right (and the env table name).
 */
export const CONTACT_FIELDS = {
  name: "Name",
  message: "Description",
  need: "Section",
  email: "Email",
  organization: "Organization",
  language: "Language",
  source: "Source",
} as const;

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
