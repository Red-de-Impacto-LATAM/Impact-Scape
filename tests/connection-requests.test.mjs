import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

// Next resolves this marker to its empty server entry when building the server bundle.
const jiti = createJiti(import.meta.url, {
  fsCache: false,
  alias: {
    "@": fileURLToPath(new URL("../", import.meta.url)),
    "server-only": fileURLToPath(new URL("../node_modules/next/dist/compiled/server-only/empty.js", import.meta.url)),
  },
});

const { POST } = jiti("../app/api/connection-requests/route.ts");
const { POST: localPOST } = jiti("../app/api/dev/connection-requests/route.ts");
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
let respondToWrite;
let savedEnvironment;

beforeEach(() => {
  savedEnvironment = process.env;
  process.env = { ...savedEnvironment, ...environment };
  writes.length = 0;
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

test("the public route stays closed with credentials, and spoofed session data cannot open it", async () => {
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
  Object.assign(process.env, {
    NODE_ENV: "production", CONNECTION_REQUEST_TEST_ENABLED: "true",
    __NEXT_PRIVATE_ORIGIN: "http://127.0.0.1:3000", CONNECTION_REQUEST_TEST_REQUESTER_ORG: "Local A",
    CONNECTION_REQUEST_TEST_TARGET_ORG: "Local B", AIRTABLE_CONNECTION_TEST_BASE_ID: "appL32uTNN3QQTPVe",
    AIRTABLE_CONNECTION_TEST_TABLE_ID: "tblS9TNBy9FLN8vz7", AIRTABLE_CONNECTION_TEST_TOKEN: "fake-local-token",
  });
  const host = "127.0.0.1:3000";
  const localRequest = (requestOrigin = `http://${host}`, details = values.details) => {
    return request({ ...values, details, targetId: "connection-request-test" }, { host, origin: requestOrigin });
  };
  assert.equal((await localPOST(localRequest())).status, 404);
  process.env.NODE_ENV = "development";
  assert.equal((await localPOST(localRequest(origin))).status, 403);
  assert.equal(writes.length, 0);
  const responses = await Promise.all([localPOST(localRequest()), localPOST(localRequest())]);
  assert.deepEqual(responses.map(({ status }) => status), [201, 201]);
  assert.equal((await localPOST(localRequest(undefined, "Different details"))).status, 409);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].url, "https://api.airtable.com/v0/appL32uTNN3QQTPVe/tblS9TNBy9FLN8vz7");
  assert.equal(writes[0].init.headers.Authorization, "Bearer fake-local-token");
  assert.deepEqual(writes[0].body.records[0].fields, {
    "Requester Organization": "Local A", "Target Organization": "Local B", "Requester Name": values.requesterName,
    "Requester Email": values.email, "Reason for Connection": "Explore a partnership", "Preferred Meeting Time": "No rush",
    "Additional Details": values.details, "Consent to Share Contact": true, Status: "Pending", Language: "English",
  });
});
