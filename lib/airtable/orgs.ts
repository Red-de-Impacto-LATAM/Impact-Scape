import "server-only";
import { formulaString, listRecords, type AirtableRecord } from "./client";
import { mappingReadConnection, mappingTable, mappingView } from "./env";
import { MEMBER_VALUE, ORG_FIELDS, ORG_PRIVATE_FIELDS } from "./fields";

// Read functions for the orgs in RIL's mapping base. Server only.

/** How long Next.js keeps org data before asking Airtable again (1 hour). */
const ORGS_CACHE_SECONDS = 60 * 60;

export type Org = {
  id: string; // Airtable record ID, recXXXXXXXXXXXXXX. Use it in URLs: /orgs/[id]
  name: string;
  /** Airtable attachment URL. It EXPIRES after a few hours, so don't store it anywhere. */
  logoUrl: string | null;
  operatingCountries: string[];
  nature: string[];
  stage: string | null;
  foundedYear: number | null;
  city: string | null;
  state: string | null;
  country: string | null;
  mainSdg: string | null;
  secondarySdgs: string[];
  audience: string[];
  category: string[];
  role: string[];
  brochureUrl: string | null;
  cohortYear: string | null;
  isMember: boolean;
};

// Airtable sends a single select as a string, a multi select or lookup as a list,
// and an empty cell as nothing at all. These helpers turn any of those into one shape.
function asList(value: unknown): string[] {
  if (value === undefined || value === null || value === "") return [];
  const items = Array.isArray(value) ? value : [value];
  return items.map((item) => String(item).trim()).filter(Boolean);
}

function asText(value: unknown): string | null {
  return asList(value)[0] ?? null;
}

function asNumber(value: unknown): number | null {
  const text = asText(value);
  if (text === null) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

function asLogoUrl(value: unknown): string | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const file = value[0] as { url?: string; thumbnails?: { large?: { url?: string } } };
  return file.thumbnails?.large?.url ?? file.url ?? null;
}

/** Turns an Airtable record into a clean Org. Only fields listed in ORG_FIELDS can reach it. */
export function toOrg(record: AirtableRecord): Org {
  const f = record.fields;
  return {
    id: record.id,
    name: asText(f[ORG_FIELDS.name]) ?? "",
    logoUrl: asLogoUrl(f[ORG_FIELDS.logo]),
    operatingCountries: asList(f[ORG_FIELDS.operatingCountries]),
    nature: asList(f[ORG_FIELDS.nature]),
    stage: asText(f[ORG_FIELDS.stage]),
    foundedYear: asNumber(f[ORG_FIELDS.foundedYear]),
    city: asText(f[ORG_FIELDS.city]),
    state: asText(f[ORG_FIELDS.state]),
    country: asText(f[ORG_FIELDS.country]),
    mainSdg: asText(f[ORG_FIELDS.mainSdg]),
    secondarySdgs: asList(f[ORG_FIELDS.secondarySdgs]),
    audience: asList(f[ORG_FIELDS.audience]),
    category: asList(f[ORG_FIELDS.category]),
    role: asList(f[ORG_FIELDS.role]),
    brochureUrl: asText(f[ORG_FIELDS.brochureUrl]),
    cohortYear: asText(f[ORG_FIELDS.cohortYear]),
    isMember: asText(f[ORG_FIELDS.isMember]) === MEMBER_VALUE,
  };
}

const PUBLIC_FIELD_NAMES = Object.values(ORG_FIELDS);

/** Every org in the mapping base (about 575). Cached for an hour. */
export async function getOrgs(): Promise<Org[]> {
  const records = await listRecords(mappingReadConnection(), mappingTable(), {
    fields: PUBLIC_FIELD_NAMES,
    view: mappingView(),
    revalidateSeconds: ORGS_CACHE_SECONDS,
  });
  return records.map(toOrg).filter((org) => org.name !== "");
}

/** Only member orgs (Miembro = Sí). */
export async function getMemberOrgs(): Promise<Org[]> {
  return (await getOrgs()).filter((org) => org.isMember);
}

/** One org by record ID, or null. Uses the cached getOrgs() list, so it only sees public fields and the chosen view. */
export async function getOrgById(id: string): Promise<Org | null> {
  if (!/^rec[a-zA-Z0-9]{14}$/.test(id)) return null;
  return (await getOrgs()).find((org) => org.id === id) ?? null;
}

/**
 * For sign-in: finds the MEMBER org that has this email among its contacts.
 * Returns only the org's id and name, never the emails. Not cached, so a member
 * RIL just added (or removed) is seen right away.
 */
export async function findMemberOrgByEmail(email: string): Promise<{ id: string; name: string } | null> {
  const match = await findOrgByEmail(email);
  return match?.isMember ? { id: match.id, name: match.name } : null;
}

/** Finds an exact contact email and returns membership separately from existence. */
export async function findOrgByEmail(email: string): Promise<{ id: string; name: string; isMember: boolean } | null> {
  const wanted = email.trim().toLowerCase();
  if (!wanted.includes("@")) return null;

  const emailField = ORG_PRIVATE_FIELDS.contactEmails;
  const formula = `FIND(${formulaString(wanted)}, LOWER(ARRAYJOIN({${emailField}}, ",")))`;
  const records = await listRecords(mappingReadConnection(), mappingTable(), {
    fields: [ORG_FIELDS.name, emailField, ORG_FIELDS.isMember],
    filterByFormula: formula,
  });

  // ...then we check for an exact match, so "ana@x.org" doesn't match "juliana@x.org".
  const match = records.find((record) =>
    asList(record.fields[emailField]).some((value) =>
      value.split(/[,;\s]+/).some((part) => part.toLowerCase() === wanted),
    ),
  );
  if (!match) return null;
  const rawMember = match.fields[ORG_FIELDS.isMember];
  const isMember = rawMember === true || asList(rawMember).some((value) => {
    const normalized = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
    return normalized === "si" || normalized === "true" || normalized === "1" || normalized === "member";
  });
  return { id: match.id, name: asText(match.fields[ORG_FIELDS.name]) ?? "", isMember };
}
