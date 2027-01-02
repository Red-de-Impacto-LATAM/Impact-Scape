import "server-only";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { config } from "@/lib/config";
import { accessStore } from "./access";
import { emailBody, sendAuthEmail } from "./email";
import { memberRepository } from "./members";
import { createToken, readToken } from "./tokens";
import type { AccessStatus } from "./types";

// Member sign-in, following RIL's rule (Dec 28):
// 1. First sign-up: we check the email is a member contact in the mapping table, add a Pending
//    row to the Member access table and email RIL. Nobody gets in yet.
// 2. RIL sets Status to Approved in Airtable. From then on, signing in is automatic: the person
//    asks for a link, clicks it, and gets a session cookie for config.auth.sessionDays (7).
// 3. RIL sets Status to Revoked: new links are refused and open sessions stop within
//    config.auth.accessCheckSeconds, because every session is checked against the table.

const cookieName = "impact_member_session";
const DAY_MS = 86_400_000;
const rilEmail = () => process.env.RIL_NOTIFY_EMAIL || config.development.mockRilEmail;

export type SignInResult = "guest" | "approval_pending" | "verification_sent" | "revoked";

export function normalizeEmail(email: unknown): string | null {
  if (typeof email !== "string") return null;
  const value = email.trim().toLowerCase();
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}

/**
 * The site address used in emailed links. Never taken from the request's Host header in production,
 * because a faked Host would put a working sign-in link to another site in a member's inbox.
 */
export function publicOrigin(request: Request): string {
  const configured = process.env.AUTH_PUBLIC_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL) return `https://${process.env.VERCEL_BRANCH_URL}`;
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  if (process.env.NODE_ENV === "development") return new URL(request.url).origin;
  throw new Error("AUTH_PUBLIC_URL is missing (the site address, for example https://mapeo.redimpacto.org).");
}

export async function requestMemberAccess(email: string, origin: string, locale: string): Promise<SignInResult> {
  const member = await memberRepository().findByEmail(email);
  if (!member?.isMember) return "guest";

  const store = accessStore();
  const access = await store.find(member.email);

  if (!access) {
    await store.createPending({ email: member.email, organization: member.name, organizationId: member.id, language: locale });
    // RIL reads it in Spanish, like the contact form email. Reply goes straight to the member.
    const t = await getTranslations({ locale: "es", namespace: "AuthEmail" });
    const adminUrl = store.adminUrl();
    const body = emailBody(
      [t("approvalBody", { organization: member.name, email: member.email }), t("approvalHowTo")],
      adminUrl ? { label: t("approvalButton"), url: adminUrl } : undefined,
    );
    await sendAuthEmail({ to: rilEmail(), replyTo: member.email, subject: t("approvalSubject", { organization: member.name }), ...body });
    return "approval_pending";
  }

  if (access.status === "pending") return "approval_pending";
  if (access.status === "revoked") return "revoked";

  const token = createToken(
    { purpose: "login", email: access.email, orgId: access.organizationId, orgName: access.organization },
    config.auth.linkExpiryMinutes * 60_000,
  );
  const url = `${origin}/api/auth/verify?token=${encodeURIComponent(token)}&locale=${encodeURIComponent(locale)}`;
  const t = await getTranslations({ locale, namespace: "AuthEmail" });
  const body = emailBody([t("signInBody", { minutes: config.auth.linkExpiryMinutes })], { label: t("signInButton"), url });
  await sendAuthEmail({ to: access.email, subject: t("signInSubject"), ...body });
  return "verification_sent";
}

/** Checks the emailed link and, if it's good, starts a session. Each link works once. */
export async function verifyEmailToken(token: string): Promise<{ ok: boolean }> {
  const link = readToken(token, "login");
  if (!link) return { ok: false };

  const access = await accessStore().find(link.email);
  if (!access || access.status !== "approved") return { ok: false };
  // Single use: once a link is used we save the time, and any link made before that is refused.
  // Airtable date fields drop the seconds (11:13:40 is saved as 11:13), so the saved time is
  // treated as "some time within that minute": links made before the end of that minute are refused.
  if (access.lastSignIn !== null && access.lastSignIn + 60_000 > link.issuedAt) return { ok: false };

  const now = Date.now();
  await accessStore().markSignedIn(access.id, now);
  rememberStatus(access.email, "approved");

  const session = createToken(
    { purpose: "session", email: access.email, orgId: access.organizationId, orgName: access.organization },
    config.auth.sessionDays * DAY_MS,
    now,
  );
  const jar = await cookies();
  jar.set(cookieName, session, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: config.auth.sessionDays * 86_400,
  });
  return { ok: true };
}

// Short memory of each person's Status, so not every page view asks Airtable.
// A revoke takes effect within config.auth.accessCheckSeconds.
const statusCache = new Map<string, { status: AccessStatus | null; until: number }>();
function rememberStatus(email: string, status: AccessStatus | null) {
  statusCache.set(email, { status, until: Date.now() + config.auth.accessCheckSeconds * 1000 });
}
async function currentStatus(email: string): Promise<AccessStatus | null> {
  const cached = statusCache.get(email);
  if (cached && cached.until > Date.now()) return cached.status;
  const access = await accessStore().find(email);
  rememberStatus(email, access?.status ?? null);
  return access?.status ?? null;
}

/** The signed-in member, or null for guests, expired sessions and revoked access. */
export async function currentMember(): Promise<{ email: string; orgId: string; orgName: string } | null> {
  const jar = await cookies();
  const session = readToken(jar.get(cookieName)?.value, "session");
  if (!session) return null;
  try {
    if ((await currentStatus(session.email)) !== "approved") return null;
  } catch (error) {
    console.error("Member access check failed", error);
    return null;
  }
  return { email: session.email, orgId: session.orgId, orgName: session.orgName };
}

export async function signOut() {
  const jar = await cookies();
  jar.delete(cookieName);
}
