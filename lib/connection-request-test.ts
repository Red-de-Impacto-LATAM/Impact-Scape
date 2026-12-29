import "server-only";

const targetId = "connection-request-test";

export function isLoopbackDevelopmentHost(host: string | null) {
  // Next sets this origin at startup. Require an explicit loopback bind as well as a loopback Host header.
  return process.env.NODE_ENV === "development" && !!host && /^127\.0\.0\.1:\d{1,5}$/.test(host) &&
    process.env.__NEXT_PRIVATE_ORIGIN === "http://" + host;
}

export function getConnectionRequestTestProfile(host: string | null) {
  if (!isLoopbackDevelopmentHost(host) || process.env.CONNECTION_REQUEST_TEST_ENABLED !== "true") {
    return null;
  }

  const requesterOrganization = process.env.CONNECTION_REQUEST_TEST_REQUESTER_ORG?.trim();
  const targetOrganization = process.env.CONNECTION_REQUEST_TEST_TARGET_ORG?.trim();

  if (!requesterOrganization || !targetOrganization || requesterOrganization === targetOrganization) {
    return null;
  }

  // These are local fixtures. A deployed submission must use the verified member session.
  return { targetId, requesterOrganization, targetOrganization };
}
