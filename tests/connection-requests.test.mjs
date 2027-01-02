import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, mock, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

// Next resolves this marker to its empty server entry when building the server bundle.
const jiti = createJiti(import.meta.url, {
  fsCache: false,
  alias: {
    "@": fileURLToPath(new URL("../", import.meta.url)),
    "server-only": fileURLToPath(new URL("../node_modules/next/dist/compiled/server-only/empty.js", import.meta.url)),
    "next-intl/server": fileURLToPath(new URL("./stubs/next-intl-server.mjs", import.meta.url)),
  },
});

const { POST } = jiti("../app/api/connection-requests/route.ts");
const { POST: contactAirtablePOST } = jiti("../app/api/inquiries/airtable/route.ts");
const { POST: diagnosticPOST } = jiti("../app/api/dev/airtable-check/route.ts");
const { POST: localPOST } = jiti("../app/api/dev/connection-requests/route.ts");
const { getConnectionRequestTestProfile } = jiti("../lib/connection-request-test.ts");
const { submitConnectionRequest } = jiti("../lib/connection-request-submission.ts");
const { createProductionConnectionRequest } = jiti("../lib/airtable/index.ts");
const { ORG_FIELDS, ORG_PRIVATE_FIELDS } = jiti("../lib/airtable/fields.ts");

const requesterOrganization = { id: "rec11111111111111", name: "Verified requester org" };
const targetOrganization = { id: "rec22222222222222", name: "Published target org" };
const session = { verifiedEmail: "member@example.org", organizationId: requesterOrganization.id };
const verifySession = async () => session;
const origin = "https://example.org";
const values = {
  requesterName: "Test Member", email: "contact@example.org", phone: "", reason: "partnership",
  meetingTime: "noRush", details: "A sample request.", consent: true, language: "en",
  targetId: targetOrganization.id, submissionId: "11111111-1111-4111-8111-111111111111",
};

const localHost = "127.0.0.1:3000";
const localOrigin = `http://${localHost}`;
const testBaseId = "app55555555555555";
const testTableId = "tbl55555555555555";
const protectedRilBaseIds = ["app77777777777777", "appAAAAAAAAAAAAAA"];
const localEnvironment = {
  NODE_ENV: "development",
  __NEXT_PRIVATE_ORIGIN: localOrigin,
  CONNECTION_REQUEST_TEST_ENABLED: "true",
  CONNECTION_REQUEST_TEST_REQUESTER_ORG: "Local A",
  CONNECTION_REQUEST_TEST_TARGET_ORG: "Local B",
  AIRTABLE_CONNECTION_TEST_BASE_ID: testBaseId,
  AIRTABLE_CONNECTION_TEST_TABLE_ID: testTableId,
  AIRTABLE_CONNECTION_TEST_TOKEN: "fake-local-token",
  AIRTABLE_PROTECTED_RIL_BASE_IDS: protectedRilBaseIds.join(", "),
  AIRTABLE_ALLOW_TEST_WRITES: "true",
  AIRTABLE_REQUESTS_BASE_ID: testBaseId,
  AIRTABLE_REQUESTS_TABLE: "Tasks",
  AIRTABLE_REQUESTS_TOKEN: "fake-diagnostic-token",
};

const fieldMap = {
  requesterOrganization: "From", targetOrganization: "To", requesterName: "Contact", email: "Email",
  phone: "Phone", reason: "Reason", meetingTime: "When", details: "Details", consent: "Consent",
  language: "Language", status: "State", submissionId: "Submission key",
};
const valueMap = {
  requesterOrganization: "name", targetOrganization: "linkedRecord",
  reason: { partnership: "Partner", funding: "Fund", research: "Research", services: "Services", other: "Other" },
  meetingTime: { nextMonth: "Soon", nextThreeMonths: "This quarter", noRush: "Flexible" },
  language: { en: "English", es: "Spanish", pt: "Portuguese" }, status: "New request",
};
const environment = {
  CONNECTION_REQUESTS_ENABLED: "true",
  CONNECTION_REQUESTS_ORIGIN: origin,
  AIRTABLE_CONNECTION_REQUESTS_BASE_ID: "app11111111111111",
  AIRTABLE_CONNECTION_REQUESTS_TABLE: "Configured requests",
  AIRTABLE_CONNECTION_REQUESTS_TOKEN: "fake-request-token",
  AIRTABLE_CONNECTION_REQUESTS_FIELDS: JSON.stringify(fieldMap),
  AIRTABLE_CONNECTION_REQUESTS_VALUES: JSON.stringify(valueMap),
  AIRTABLE_MAPPING_BASE_ID: "app22222222222222",
  AIRTABLE_MAPPING_TABLE: "Mapping",
  AIRTABLE_MAPPING_READ_TOKEN: "fake-read-token",
  AIRTABLE_MAPPING_VIEW: "Published",
};

const writes = [];
let fetchMock;
let memberOrgId;
let localSubmissionId;
let respondToWrite;
let savedEnvironment;

beforeEach(() => {
  savedEnvironment = process.env;
  process.env = { ...savedEnvironment, ...environment };
  writes.length = 0;
  localSubmissionId = randomUUID();
  memberOrgId = requesterOrganization.id;
  respondToWrite = () => Response.json({ records: [{ id: "rec33333333333333" }] });
  fetchMock = mock.method(globalThis, "fetch", async (url, init) => {
    if (init.method === "POST") {
      writes.push({ url, init, body: JSON.parse(init.body) });
      return respondToWrite();
    }
    const query = new URL(url).searchParams;
    if (query.has("filterByFormula")) {
      assert.ok(query.get("filterByFormula").includes(session.verifiedEmail));
      assert.equal(init.cache, "no-store");
      return Response.json({ records: memberOrgId ? [{
        id: memberOrgId,
        fields: { [ORG_FIELDS.name]: requesterOrganization.name, [ORG_PRIVATE_FIELDS.contactEmails]: [session.verifiedEmail] },
      }] : [] });
    }
    assert.equal(query.get("view"), "Published");
    return Response.json({ records: [{ id: targetOrganization.id, fields: { [ORG_FIELDS.name]: targetOrganization.name } }] });
  });
});

afterEach(() => {
  mock.restoreAll();
  process.env = savedEnvironment;
});

function request(body = values, headers = {}) {
  return new Request(`${origin}/api/connection-requests`, {
    method: "POST",
    headers: { origin, "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function localRequest(overrides = {}, headers = {}) {
  return request({ ...values, targetId: "connection-request-test", submissionId: localSubmissionId, ...overrides }, {
    host: localHost, origin: localOrigin, ...headers,
  });
}

function diagnosticRequest(headers = {}) {
  return new Request(`${localOrigin}/api/dev/airtable-check`, {
    method: "POST", headers: { host: localHost, origin: localOrigin, ...headers },
  });
}

function contactRequest() {
  return new Request(`${localOrigin}/api/inquiries/airtable`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: values.requesterName, email: values.email, organization: "Local A",
      need: "Something else", message: values.details, language: "en",
    }),
  });
}

test("the public route stays closed with credentials, and spoofed session data cannot open it", async () => {
  Object.assign(process.env, localEnvironment, { NODE_ENV: "production" });
  const forged = request({ ...values, verifiedEmail: session.verifiedEmail, organizationId: session.organizationId }, {
    cookie: "session=fake", "x-member-email": session.verifiedEmail,
  });
  assert.equal((await POST(forged)).status, 401);
  delete process.env.CONNECTION_REQUESTS_ENABLED;
  assert.equal((await POST(request())).status, 404);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("rejects a verified account without an organization, own-org requests, and cross-origin submissions", async () => {
  assert.equal((await submitConnectionRequest(request(), async () => ({ ...session, organizationId: null }))).status, 403);
  assert.equal((await submitConnectionRequest(request({ ...values, targetId: session.organizationId }), verifySession)).status, 403);
  assert.equal((await submitConnectionRequest(request(values, { origin: "https://different.example.org" }), verifySession)).status, 403);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("rechecks current membership and rejects another organization with the same contact email", async () => {
  for (const id of [null, "rec44444444444444"]) {
    memberOrgId = id;
    assert.equal((await submitConnectionRequest(request(), verifySession)).status, 403);
  }
  assert.equal(writes.length, 0);
});

test("rejects invalid form data and body formats before looking up organizations", async () => {
  for (const input of ["{", [], { ...values, email: "invalid" }, { ...values, consent: false },
    { ...values, targetId: "invalid" }, { ...values, language: "fr" }, { ...values, submissionId: "invalid" }]) {
    assert.equal((await submitConnectionRequest(request(input), verifySession)).status, 400);
  }
  assert.equal((await submitConnectionRequest(request(values, { "content-type": "text/plain" }), verifySession)).status, 415);
  assert.equal((await submitConnectionRequest(request({ ...values, details: "a".repeat(16 * 1024) }), verifySession)).status, 413);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("rejects a target that is absent from the mapping directory", async () => {
  const response = await submitConnectionRequest(request({ ...values, targetId: "rec44444444444444" }), verifySession);
  assert.equal(response.status, 404);
  assert.equal(writes.length, 0);
});

test("uses verified organizations and the configured field and value mappings", async () => {
  const response = await submitConnectionRequest(request({
    ...values, requesterOrganization: "Forged requester", targetOrganization: "Forged target",
    verifiedEmail: "different@example.org", organizationId: "rec44444444444444",
  }), verifySession);
  assert.equal(response.status, 201);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].url, "https://api.airtable.com/v0/app11111111111111/Configured%20requests");
  assert.equal(writes[0].init.headers.Authorization, "Bearer fake-request-token");
  assert.deepEqual(writes[0].body, {
    typecast: false,
    records: [{ fields: {
      From: requesterOrganization.name, To: [targetOrganization.id], Contact: values.requesterName,
      Email: values.email, Reason: "Partner", When: "Flexible", Details: values.details,
      Consent: true, Language: "English", State: "New request", "Submission key": values.submissionId,
    } }],
  });
});

test("missing credentials or invalid mappings fail closed without calling the write API", async () => {
  for (const name of Object.keys(environment).filter((name) => name.startsWith("AIRTABLE_CONNECTION_REQUESTS_"))) {
    delete process.env[name];
    assert.equal(await createProductionConnectionRequest({ ...values, requesterOrganization, targetOrganization }), null, name);
    process.env[name] = environment[name];
  }
  process.env.AIRTABLE_CONNECTION_REQUESTS_FIELDS = JSON.stringify({ ...fieldMap, email: fieldMap.details });
  assert.equal((await submitConnectionRequest(request(), verifySession)).status, 503);
  assert.equal(writes.length, 0);
});

test("handles Airtable rejection, timeout, server failure, and unconfirmed writes without automatic retries", async () => {
  for (const [writeResponse, status] of [
    [() => Response.json({ error: { message: "internal destination details" } }, { status: 422 }), 503],
    [() => new Response(null, { status: 429 }), 503],
    [() => new Response(null, { status: 408 }), 502],
    [() => new Response(null, { status: 502 }), 502],
    [() => Response.json({ records: [] }), 502],
    [() => { throw new DOMException("Timed out", "TimeoutError"); }, 502],
  ]) {
    respondToWrite = writeResponse;
    const previousWrites = writes.length;
    const response = await submitConnectionRequest(request(), verifySession);
    assert.equal(response.status, status);
    assert.equal(await response.text(), "");
    assert.equal(writes.length, previousWrites + 1);
  }
});

test("the local route keeps its loopback guard, test table mapping, and duplicate protection", async () => {
  Object.assign(process.env, localEnvironment, { NODE_ENV: "production" });
  assert.equal((await localPOST(localRequest())).status, 404);
  assert.equal((await diagnosticPOST(diagnosticRequest())).status, 404);
  process.env.NODE_ENV = "development";
  assert.equal((await localPOST(localRequest({}, { host: "example.org" }))).status, 404);
  assert.equal((await localPOST(localRequest({}, { origin }))).status, 403);
  assert.equal((await diagnosticPOST(diagnosticRequest({ origin }))).status, 403);
  assert.equal(writes.length, 0);
  const responses = await Promise.all([localPOST(localRequest()), localPOST(localRequest())]);
  assert.deepEqual(responses.map(({ status }) => status), [201, 201]);
  assert.equal((await localPOST(localRequest({ details: "Different details" }))).status, 409);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].url, `https://api.airtable.com/v0/${testBaseId}/${testTableId}`);
  assert.equal(writes[0].init.headers.Authorization, "Bearer fake-local-token");
  assert.deepEqual(writes[0].body.records[0].fields, {
    "Requester Organization": "Local A", "Target Organization": "Local B", "Requester Name": values.requesterName,
    "Requester Email": values.email, "Reason for Connection": "Explore a partnership", "Preferred Meeting Time": "No rush",
    "Additional Details": values.details, "Consent to Share Contact": true, Status: "Pending", Language: "English",
  });
});

test("developers can use different test base IDs, table IDs, and scoped credentials", async () => {
  Object.assign(process.env, localEnvironment);
  const destinations = [
    [testBaseId, testTableId, "fake-local-token"],
    ["app66666666666666", "tbl66666666666666", "fake-second-developer-token"],
  ];
  for (const [baseId, tableId, token] of destinations) {
    Object.assign(process.env, {
      AIRTABLE_CONNECTION_TEST_BASE_ID: ` ${baseId} `,
      AIRTABLE_CONNECTION_TEST_TABLE_ID: ` ${tableId} `,
      AIRTABLE_CONNECTION_TEST_TOKEN: token,
    });
    const response = await localPOST(localRequest({ submissionId: randomUUID() }));
    assert.equal(response.status, 201);
    assert.equal(await response.text(), "");
    assert.equal(response.headers.has("Authorization"), false);
    assert.equal(writes.at(-1).url, `https://api.airtable.com/v0/${baseId}/${tableId}`);
    assert.equal(writes.at(-1).init.headers.Authorization, `Bearer ${token}`);
    assert.equal(JSON.stringify(writes.at(-1).body).includes(token), false);
  }
  assert.equal(writes.length, destinations.length);
});

test("neither local write route reaches Airtable for a protected base", async () => {
  Object.assign(process.env, localEnvironment);
  const blocked = [protectedRilBaseIds[0], "appaaaaaaaaaaaaaa", environment.AIRTABLE_MAPPING_BASE_ID, environment.AIRTABLE_CONNECTION_REQUESTS_BASE_ID];
  for (const baseId of blocked) {
    process.env.AIRTABLE_CONNECTION_TEST_BASE_ID = baseId;
    process.env.AIRTABLE_REQUESTS_BASE_ID = baseId;
    assert.equal((await localPOST(localRequest())).status, 503);
    assert.equal((await diagnosticPOST(diagnosticRequest())).status, 503);
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("both local routes fail closed for a missing, empty, or malformed protected-base list", async () => {
  Object.assign(process.env, localEnvironment);
  for (const list of [undefined, "", "  ", "not-an-id", `${protectedRilBaseIds[0]},not-an-id`, `${protectedRilBaseIds[0]},`]) {
    if (list === undefined) delete process.env.AIRTABLE_PROTECTED_RIL_BASE_IDS;
    else process.env.AIRTABLE_PROTECTED_RIL_BASE_IDS = list;
    assert.equal((await localPOST(localRequest())).status, 503);
    assert.equal((await diagnosticPOST(diagnosticRequest())).status, 503);
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("the contact writer also blocks protected and unknown destinations in development", async () => {
  Object.assign(process.env, localEnvironment, { AIRTABLE_REQUESTS_CONTACT_TABLE: testTableId });
  mock.method(console, "error", () => {});

  process.env.AIRTABLE_REQUESTS_BASE_ID = `https://airtable.com/${protectedRilBaseIds[0]}/${testTableId}`;
  assert.equal((await contactAirtablePOST(contactRequest())).status, 502);

  process.env.AIRTABLE_REQUESTS_BASE_ID = testBaseId;
  delete process.env.AIRTABLE_PROTECTED_RIL_BASE_IDS;
  assert.equal((await contactAirtablePOST(contactRequest())).status, 502);

  process.env.AIRTABLE_PROTECTED_RIL_BASE_IDS = localEnvironment.AIRTABLE_PROTECTED_RIL_BASE_IDS;
  process.env.AIRTABLE_ALLOW_TEST_WRITES = "false";
  assert.equal((await contactAirtablePOST(contactRequest())).status, 502);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("the contact writer keeps PR #9's table and fields for an allowed test base", async () => {
  Object.assign(process.env, localEnvironment, {
    AIRTABLE_REQUESTS_BASE_ID: `https://airtable.com/${testBaseId}/${testTableId}`,
    AIRTABLE_REQUESTS_CONTACT_TABLE: `https://airtable.com/${testBaseId}/${testTableId}`,
  });
  const response = await contactAirtablePOST(contactRequest());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(writes.length, 1);
  assert.equal(writes[0].url, `https://api.airtable.com/v0/${testBaseId}/${testTableId}`);
  assert.deepEqual(writes[0].body.records[0].fields, {
    Name: values.requesterName, Email: values.email, Organization: "Local A",
    Section: "Something else", Description: values.details, Language: "en", Source: "contact",
  });
});

function dataRequestRequest(extra = {}) {
  return new Request(`${localOrigin}/api/inquiries/airtable`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      source: "data-request", name: values.requesterName, email: values.email, organization: "Local A",
      phone: "+57 300 123 4567", dataLooking: "Funding data", dataUse: "A report", language: "es", ...extra,
    }),
  });
}

test("a data request goes to the contact table with Source and its own columns", async () => {
  Object.assign(process.env, localEnvironment, { AIRTABLE_REQUESTS_CONTACT_TABLE: testTableId });
  delete process.env.AIRTABLE_REQUESTS_DATA_TABLE;
  const response = await contactAirtablePOST(dataRequestRequest({ collaboration: "Joint projects" }));
  assert.equal(response.status, 200);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].url, `https://api.airtable.com/v0/${testBaseId}/${testTableId}`);
  assert.deepEqual(writes[0].body.records[0].fields, {
    Name: values.requesterName, Email: values.email, Organization: "Local A", Language: "es",
    Source: "data-request", Phone: "+57 300 123 4567", "Data requested": "Funding data", "Intended use": "A report",
    "Additional answers": "¿Le gustaría a tu organización colaborar con RIL u otros miembros?: Joint projects",
  });
});

test("a data request leaves out an empty phone and unanswered extra questions", async () => {
  Object.assign(process.env, localEnvironment, { AIRTABLE_REQUESTS_CONTACT_TABLE: testTableId });
  const response = await contactAirtablePOST(dataRequestRequest({ phone: "" }));
  assert.equal(response.status, 200);
  const fields = writes[0].body.records[0].fields;
  assert.equal("Phone" in fields, false);
  assert.equal("Additional answers" in fields, false);
});

test("AIRTABLE_REQUESTS_DATA_TABLE sends data requests to that table without Source", async () => {
  const dataTableId = "tbl55555555555555";
  Object.assign(process.env, localEnvironment, {
    AIRTABLE_REQUESTS_CONTACT_TABLE: testTableId,
    AIRTABLE_REQUESTS_DATA_TABLE: dataTableId,
  });
  const response = await contactAirtablePOST(dataRequestRequest());
  assert.equal(response.status, 200);
  assert.equal(writes[0].url, `https://api.airtable.com/v0/${testBaseId}/${dataTableId}`);
  assert.equal("Source" in writes[0].body.records[0].fields, false);
});

test("invalid data requests are rejected before reaching Airtable", async () => {
  Object.assign(process.env, localEnvironment, { AIRTABLE_REQUESTS_CONTACT_TABLE: testTableId });
  for (const bad of [{ email: "a@b" }, { name: "1234" }, { phone: "abc" }, { dataLooking: "" }, { source: "other" }]) {
    assert.equal((await contactAirtablePOST(dataRequestRequest(bad))).status, 400, JSON.stringify(bad));
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("the local form skips writes for missing or invalid destination settings", async () => {
  for (const [name, invalidValue] of [
    ["AIRTABLE_CONNECTION_TEST_BASE_ID", "app55555555555555/other"],
    ["AIRTABLE_CONNECTION_TEST_TABLE_ID", "a table name"],
    ["AIRTABLE_CONNECTION_TEST_TOKEN", "invalid\nheader"],
  ]) {
    Object.assign(process.env, localEnvironment);
    delete process.env[name];
    assert.equal((await localPOST(localRequest())).status, 503, name);
    process.env[name] = invalidValue;
    assert.equal((await localPOST(localRequest())).status, 503, name);
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("local profiles and responses keep credentials server-side, including on Airtable errors", async () => {
  Object.assign(process.env, localEnvironment);
  assert.deepEqual(getConnectionRequestTestProfile(localHost), {
    targetId: "connection-request-test", requesterOrganization: "Local A", targetOrganization: "Local B",
  });

  const diagnosticToken = localEnvironment.AIRTABLE_REQUESTS_TOKEN;
  const response = await diagnosticPOST(diagnosticRequest());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, createdRecordId: "rec33333333333333", table: "Tasks" });
  assert.equal(writes[0].init.headers.Authorization, `Bearer ${diagnosticToken}`);

  respondToWrite = () => Response.json({ error: { type: diagnosticToken, message: diagnosticToken } }, { status: 401 });
  const diagnosticError = await diagnosticPOST(diagnosticRequest());
  assert.equal(diagnosticError.status, 502);
  assert.deepEqual(await diagnosticError.json(), { ok: false, status: 401, type: "AIRTABLE_ERROR" });

  const formToken = localEnvironment.AIRTABLE_CONNECTION_TEST_TOKEN;
  respondToWrite = () => Response.json({ error: { type: formToken, message: formToken } }, { status: 401 });
  const formError = await localPOST(localRequest());
  assert.equal(formError.status, 503);
  assert.equal(await formError.text(), "");
});
