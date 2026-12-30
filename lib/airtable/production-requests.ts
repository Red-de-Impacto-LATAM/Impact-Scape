import "server-only";
import { routing, type Locale } from "@/i18n/routing";
import { meetingTimes, reasons, type validateConnectionRequest } from "@/lib/connection-request";
import { createRecords } from "./client";

type Organization = { id: string; name: string };
type OrganizationFormat = "name" | "recordId" | "linkedRecord";
type FormValues = Extract<ReturnType<typeof validateConnectionRequest>, { ok: true }>["values"];
type ProductionConnectionRequest = FormValues & {
  requesterOrganization: Organization;
  targetOrganization: Organization;
  language: Locale;
  submissionId: string;
};

const requiredFields = [
  "requesterOrganization", "targetOrganization", "requesterName", "email", "phone",
  "reason", "meetingTime", "details", "consent", "language",
] as const;

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function readJson(value: string | undefined) {
  try {
    return asObject(JSON.parse(value ?? "null"));
  } catch {
    return null;
  }
}

function readStrings<Key extends string>(object: Record<string, unknown>, keys: readonly Key[]) {
  const entries = keys.map((key) => [key, object[key]] as const);
  if (entries.some(([, value]) => typeof value !== "string" || !value.trim())) return null;
  return Object.fromEntries(entries) as Record<Key, string>;
}

function organizationFormat(value: unknown): OrganizationFormat | null {
  return value === "name" || value === "recordId" || value === "linkedRecord" ? value : null;
}

function productionDestination() {
  const baseId = process.env.AIRTABLE_CONNECTION_REQUESTS_BASE_ID?.trim();
  const table = process.env.AIRTABLE_CONNECTION_REQUESTS_TABLE?.trim();
  const token = process.env.AIRTABLE_CONNECTION_REQUESTS_TOKEN?.trim();
  if (!baseId || !/^app[a-zA-Z0-9]{14}$/.test(baseId) || !table || table === "." || table === ".." || !token) return null;

  const fieldConfig = readJson(process.env.AIRTABLE_CONNECTION_REQUESTS_FIELDS);
  const values = readJson(process.env.AIRTABLE_CONNECTION_REQUESTS_VALUES);
  if (!fieldConfig || !values) return null;

  const fields = readStrings(fieldConfig, requiredFields);
  const statusField = fieldConfig.status === undefined ? undefined : readStrings(fieldConfig, ["status"])?.status;
  const submissionIdField = fieldConfig.submissionId === undefined
    ? undefined : readStrings(fieldConfig, ["submissionId"])?.submissionId;
  const status = values.status === undefined ? undefined : readStrings(values, ["status"])?.status;
  if (!fields || (fieldConfig.status !== undefined && !statusField) ||
      (fieldConfig.submissionId !== undefined && !submissionIdField) ||
      (values.status !== undefined && !status) || Boolean(statusField) !== Boolean(status)) return null;

  const fieldNames = [...Object.values(fields), statusField, submissionIdField].filter(Boolean);
  if (new Set(fieldNames).size !== fieldNames.length) return null;

  const reason = readStrings(asObject(values.reason) ?? {}, reasons);
  const meetingTime = readStrings(asObject(values.meetingTime) ?? {}, meetingTimes);
  const language = readStrings(asObject(values.language) ?? {}, routing.locales);
  const requesterFormat = organizationFormat(values.requesterOrganization);
  const targetFormat = organizationFormat(values.targetOrganization);
  if (!reason || !meetingTime || !language || !requesterFormat || !targetFormat) return null;

  return {
    connection: { baseId, token }, table, fields, statusField, status, submissionIdField,
    reason, meetingTime, language, requesterFormat, targetFormat,
  } as const;
}

function organizationValue(org: Organization, format: OrganizationFormat) {
  if (format === "linkedRecord") return [org.id];
  return format === "recordId" ? org.id : org.name;
}

/** Returns the record ID, or null when the production destination is not configured. */
export async function createProductionConnectionRequest(request: ProductionConnectionRequest): Promise<string | null> {
  const destination = productionDestination();
  if (!destination) return null;

  const { fields } = destination;
  const [record] = await createRecords(destination.connection, destination.table, [{
    [fields.requesterOrganization]: organizationValue(request.requesterOrganization, destination.requesterFormat),
    [fields.targetOrganization]: organizationValue(request.targetOrganization, destination.targetFormat),
    [fields.requesterName]: request.requesterName,
    [fields.email]: request.email,
    ...(request.phone ? { [fields.phone]: request.phone } : {}),
    [fields.reason]: destination.reason[request.reason],
    [fields.meetingTime]: destination.meetingTime[request.meetingTime],
    [fields.details]: request.details,
    [fields.consent]: request.consent,
    [fields.language]: destination.language[request.language],
    ...(destination.statusField ? { [destination.statusField]: destination.status } : {}),
    ...(destination.submissionIdField ? { [destination.submissionIdField]: request.submissionId } : {}),
  }], { maxRetries: 0, signal: AbortSignal.timeout(10_000) });
  if (typeof record?.id !== "string" || !record.id) throw new Error("Airtable did not confirm a created record.");
  return record.id;
}
