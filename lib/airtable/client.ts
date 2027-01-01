import "server-only";

// Low-level Airtable REST client. Feature code should NOT import this file:
// use the functions in lib/airtable/orgs.ts and lib/airtable/requests.ts instead.
//
// Airtable limits (https://airtable.com/developers/web/api/rate-limits):
// - 5 requests per second per base. Going over returns HTTP 429 and blocks the base for 30 seconds.
// - List calls return at most 100 records per page (we follow `offset` to get every page).
// - Create calls take at most 10 records per request.

const API_URL = "https://api.airtable.com/v0";
const MAX_RETRIES = 3;
const RATE_LIMIT_WAIT_MS = 30_000;

export type AirtableConnection = {
  baseId: string;
  token: string;
};

export type AirtableRecord<F = Record<string, unknown>> = {
  id: string;
  createdTime: string;
  fields: F;
};

export type ListOptions = {
  /** Only return these fields. Always set this: it keeps private columns off the wire. */
  fields?: readonly string[];
  /** Airtable formula, for example `{Miembro} = 'Sí'`. */
  filterByFormula?: string;
  /** Name or ID of a view in the table. */
  view?: string;
  maxRecords?: number;
  /** Seconds Next.js may cache the response. Leave undefined for no cache (always fresh). */
  revalidateSeconds?: number;
};

/** Error with the Airtable status and error type, for example 403 INVALID_PERMISSIONS_OR_MODEL_NOT_FOUND. */
export class AirtableError extends Error {
  constructor(
    public status: number,
    public type: string,
    message: string,
  ) {
    super(`Airtable ${status} ${type}: ${message}`);
    this.name = "AirtableError";
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request<T>(
  conn: AirtableConnection,
  path: string,
  init: RequestInit & { next?: { revalidate?: number | false } } = {},
  maxRetries = MAX_RETRIES,
): Promise<T> {
  const url = `${API_URL}/${conn.baseId}/${path}`;

  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${conn.token}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
    });

    if (res.ok) return (await res.json()) as T;

    // 429 = too many requests. Airtable asks us to wait 30 seconds. 5xx = Airtable is having a moment.
    const retryable = res.status === 429 || res.status >= 500;
    if (retryable && attempt < maxRetries) {
      await sleep(res.status === 429 ? RATE_LIMIT_WAIT_MS : 1000 * 2 ** attempt);
      continue;
    }

    let type = "UNKNOWN";
    let message = res.statusText;
    try {
      const body = await res.json();
      // Airtable sends either { error: "TYPE" } or { error: { type, message } }.
      if (typeof body.error === "string") type = body.error;
      else if (body.error) {
        type = body.error.type ?? type;
        message = body.error.message ?? message;
      }
    } catch {
      // Body wasn't JSON; keep the status text.
    }
    throw new AirtableError(res.status, type, message);
  }
}

function tablePath(table: string) {
  return encodeURIComponent(table);
}

/** Reads every record of a table (all pages). */
export async function listRecords<F = Record<string, unknown>>(
  conn: AirtableConnection,
  table: string,
  options: ListOptions = {},
): Promise<AirtableRecord<F>[]> {
  const records: AirtableRecord<F>[] = [];
  let offset: string | undefined;

  do {
    const params = new URLSearchParams({ pageSize: "100" });
    // Return cell values the same way whatever the base's locale or timezone.
    params.set("cellFormat", "json");
    for (const field of options.fields ?? []) params.append("fields[]", field);
    if (options.filterByFormula) params.set("filterByFormula", options.filterByFormula);
    if (options.view) params.set("view", options.view);
    if (options.maxRecords) params.set("maxRecords", String(options.maxRecords));
    if (offset) params.set("offset", offset);

    const page = await request<{ records: AirtableRecord<F>[]; offset?: string }>(
      conn,
      `${tablePath(table)}?${params}`,
      options.revalidateSeconds === undefined
        ? { cache: "no-store" }
        : { next: { revalidate: options.revalidateSeconds } },
    );
    records.push(...page.records);
    offset = page.offset;
  } while (offset);

  return records;
}

/** Creates up to 10 records in one call. Never cached. */
export async function createRecords<F extends Record<string, unknown>>(
  conn: AirtableConnection,
  table: string,
  rows: F[],
  options?: { maxRetries?: number; signal?: AbortSignal },
): Promise<AirtableRecord<F>[]> {
  if (rows.length === 0) return [];
  if (rows.length > 10) throw new Error("Airtable accepts at most 10 records per create call.");

  const body = await request<{ records: AirtableRecord<F>[] }>(conn, tablePath(table), {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: options?.signal,
    // typecast stays off: a typo in a select value should fail loudly, not add a new option to RIL's base.
    body: JSON.stringify({ records: rows.map((fields) => ({ fields })), typecast: false }),
  }, options?.maxRetries);
  return body.records;
}

/** Puts a user-typed value inside an Airtable formula string safely. */
export function formulaString(value: string): string {
  return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
}

/** Updates up to 10 records in one call (only the fields given change). Never cached. */
export async function updateRecords<F extends Record<string, unknown>>(
  conn: AirtableConnection,
  table: string,
  rows: { id: string; fields: F }[],
): Promise<AirtableRecord<F>[]> {
  if (rows.length === 0) return [];
  if (rows.length > 10) throw new Error("Airtable accepts at most 10 records per update call.");

  const body = await request<{ records: AirtableRecord<F>[] }>(conn, tablePath(table), {
    method: "PATCH",
    cache: "no-store",
    redirect: "error",
    body: JSON.stringify({ records: rows, typecast: false }),
  });
  return body.records;
}
