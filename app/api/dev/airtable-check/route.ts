import { NextResponse } from "next/server";
import { AirtableError, createDiagnosticConnectionRequest, findMemberOrgByEmail, getOrgs } from "@/lib/airtable";
import { listRecords } from "@/lib/airtable/client";
import { MissingAirtableSettingError, requestsConnection, requestsTable } from "@/lib/airtable/env";
import { isLoopbackDevelopmentHost } from "@/lib/connection-request-test";

// DEVELOPMENT ONLY: checks that the Airtable tokens and field names work.
// Returns 404 in production, so it never exists on the live site.
//   GET  /api/dev/airtable-check                    -> reads both bases (no writes)
//   GET  /api/dev/airtable-check?email=a@b.org      -> also tests the member email lookup
//   POST /api/dev/airtable-check                    -> writes a sample request from loopback if explicitly enabled

const isProduction = process.env.NODE_ENV === "production";

// Say "utf-8" out loud: Windows PowerShell 5.1 otherwise shows "JÃ³venes" for "Jóvenes".
function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
}

const diagnosticTypes = new Set(["AUTHENTICATION_REQUIRED", "INVALID_PERMISSIONS_OR_MODEL_NOT_FOUND", "UNKNOWN_FIELD_NAME"]);

function describe(error: unknown) {
  if (error instanceof AirtableError) {
    return { ok: false, status: error.status, type: diagnosticTypes.has(error.type) ? error.type : "AIRTABLE_ERROR" };
  }
  if (error instanceof MissingAirtableSettingError) return { ok: false, message: error.message };
  return { ok: false, message: "Airtable connection failed." };
}

export async function GET(request: Request) {
  if (isProduction) return new NextResponse(null, { status: 404 });
  const email = new URL(request.url).searchParams.get("email");

  const result: Record<string, unknown> = {};

  try {
    const orgs = await getOrgs();
    result.mapping = {
      ok: true,
      view: process.env.AIRTABLE_MAPPING_VIEW || "(whole table)",
      totalOrgs: orgs.length,
      memberOrgs: orgs.filter((o) => o.isMember).length,
      orgsWithLogo: orgs.filter((o) => o.logoUrl).length,
      firstThree: orgs.slice(0, 3).map((o) => ({ id: o.id, name: o.name, country: o.country, isMember: o.isMember })),
    };
  } catch (error) {
    result.mapping = describe(error);
  }

  if (email) {
    try {
      const org = await findMemberOrgByEmail(email);
      result.emailLookup = { ok: true, email, matchedMemberOrg: org };
    } catch (error) {
      result.emailLookup = describe(error);
    }
  }

  try {
    const rows = await listRecords(requestsConnection(), requestsTable(), { maxRecords: 1 });
    result.requests = { ok: true, table: requestsTable(), canRead: true, sampleColumns: Object.keys(rows[0]?.fields ?? {}) };
  } catch (error) {
    result.requests = describe(error);
  }

  return json(result);
}

export async function POST(request: Request) {
  const host = request.headers.get("host");
  if (!isLoopbackDevelopmentHost(host)) return new NextResponse(null, { status: 404 });
  if (request.headers.get("origin") !== "http://" + host) return new NextResponse(null, { status: 403 });
  if (process.env.AIRTABLE_ALLOW_TEST_WRITES !== "true") {
    return json(
      { ok: false, message: "Test writes are off. Point AIRTABLE_REQUESTS_* at YOUR test base, then set AIRTABLE_ALLOW_TEST_WRITES=true in .env." },
      403,
    );
  }

  try {
    const id = await createDiagnosticConnectionRequest({
      requesterName: "Test Person",
      requesterEmail: "test@example.com",
      requesterOrg: { id: "recTESTTESTTEST01", name: "Test Org A" },
      targetOrg: { id: "recTESTTESTTEST02", name: "Test Org B" },
      message: "Test connection request from /api/dev/airtable-check. Safe to delete.",
      language: "en",
    });
    if (!id) return json({ ok: false, message: "Test write blocked. Check the local test destination and protected base list in .env.local." }, 503);
    return json({ ok: true, createdRecordId: id, table: requestsTable() });
  } catch (error) {
    return json(describe(error), 502);
  }
}
