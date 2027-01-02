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

/** Fields in the sample Tasks table used by the local Airtable diagnostic. */
export const REQUEST_FIELDS = {
  title: "Task",
  description: "Description",
  status: "Status",
} as const;

/** Status a new request gets. Must be an option that already exists in the Status column. */
export const REQUEST_STATUS_NEW = "To do";

/** Dedicated fields in Connection Requests (Test). Airtable fills Request ID and Submitted At. */
export const TEST_REQUEST_FIELDS = {
  requesterOrganization: "Requester Organization",
  targetOrganization: "Target Organization",
  requesterName: "Requester Name",
  email: "Requester Email",
  phone: "Requester Phone",
  reason: "Reason for Connection",
  meetingTime: "Preferred Meeting Time",
  details: "Additional Details",
  consent: "Consent to Share Contact",
  status: "Status",
  language: "Language",
} as const;

export const TEST_REQUEST_STATUS_NEW = "Pending";
export const TEST_REQUEST_LANGUAGES = { en: "English", es: "Spanish", pt: "Portuguese" } as const;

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

/**
 * "Request more data" submissions. By default they go to the contact ("Getting started") table,
 * which needs the Phone, Data requested, Intended use and Additional answers columns plus Source.
 * A separate table (AIRTABLE_REQUESTS_DATA_TABLE) uses the same columns but has no Source.
 */
export const DATA_REQUEST_FIELDS = {
  name: "Name",
  organization: "Organization",
  email: "Email",
  phone: "Phone",
  language: "Language",
  source: "Source",
  additionalAnswers: "Additional answers",
  /** Own columns for the main questions, keyed by question key. */
  answers: {
    dataLooking: "Data requested",
    dataUse: "Intended use",
  },
} as const;

/**
 * "Member access" table in the requests base: one row per person who asked to sign in.
 * A first sign-up adds a Pending row. RIL changes Status to Approved (or Revoked) in Airtable.
 * Status must be a single select with exactly these three options; Last sign-in is a date field
 * with time (GMT), and the rest are text (Email can be an Email field).
 */
export const MEMBER_ACCESS_FIELDS = {
  email: "Email",
  organization: "Organization",
  organizationId: "Organization ID",
  status: "Status",
  language: "Language",
  lastSignIn: "Last sign-in",
} as const;

export const MEMBER_ACCESS_STATUS = {
  pending: "Pending",
  approved: "Approved",
  revoked: "Revoked",
} as const;
