import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { config } from "@/lib/config";
import { emailService } from "./email";
import { memberRepository } from "./members";
import { readAuthState, updateState } from "./store";
import type { AuthRecord, SessionRecord } from "./types";

const cookieName = "impact_member_session";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const randomToken = () => randomBytes(32).toString("base64url");
const rilEmail = () => process.env.RIL_NOTIFY_EMAIL || config.development.mockRilEmail;
const expiry = () => Date.now() + config.auth.linkExpiryMinutes * 60_000;

export function normalizeEmail(email: unknown): string | null {
  if (typeof email !== "string") return null;
  const value = email.trim().toLowerCase();
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}

export async function requestMemberAccess(email: string, origin: string, locale: string) {
  const member = await memberRepository().findByEmail(email);
  if (!member?.isMember) return { status: "guest" as const };
  const t = await getTranslations({ locale, namespace: "AuthEmail" });

  const id = randomUUID();
  const revokeToken = randomToken();
  const record: AuthRecord = {
    id, email: member.email, orgName: member.name, status: config.auth.confirmationMode === "auto" ? "approved" : "pending",
    revokeHash: hash(revokeToken), createdAt: Date.now(),
  };
  await updateState((state) => { state.accesses.push(record); });

  if (config.auth.confirmationMode === "manual") {
    const approvalToken = randomToken();
    record.approvalHash = hash(approvalToken);
    record.approvalExpiresAt = expiry();
    await updateState((state) => { Object.assign(state.accesses.find((access) => access.id === id)!, record); });
    const approvalUrl = `${origin}/api/auth/approve/${approvalToken}?locale=${encodeURIComponent(locale)}`;
    await emailService().send(rilEmail(), t("approvalSubject", { organization: member.name }), t("approvalBody", { organization: member.name, email: member.email }), { approvalUrl });
    return { status: "approval_pending" as const };
  }

  const verificationToken = randomToken();
  record.verificationHash = hash(verificationToken);
  record.verificationExpiresAt = expiry();
  await updateState((state) => { Object.assign(state.accesses.find((access) => access.id === id)!, record); });
  const verificationUrl = `${origin}/api/auth/verify?token=${verificationToken}&locale=${encodeURIComponent(locale)}`;
  const revokeUrl = `${origin}/api/auth/revoke/${revokeToken}?locale=${encodeURIComponent(locale)}`;
  await emailService().send(member.email, t("memberVerificationSubject"), t("memberVerificationBody", { minutes: config.auth.linkExpiryMinutes }), { verificationUrl });
  await emailService().send(rilEmail(), t("rilSignInSubject", { organization: member.name }), t("rilSignInBody", { organization: member.name, email: member.email }), { revokeUrl });
  return { status: "verification_sent" as const };
}

export async function verifyEmailToken(token: string): Promise<{ ok: boolean; email?: string }> {
  const tokenHash = hash(token);
  const sessionToken = randomToken();
  const now = Date.now();
  const result = await updateState((state) => {
    const access = state.accesses.find((item) => item.verificationHash === tokenHash);
    if (!access || access.status !== "approved" || !access.verificationExpiresAt || access.verificationExpiresAt < now) return null;
    access.verificationHash = undefined;
    access.verificationExpiresAt = undefined;
    state.sessions.push({ id: hash(sessionToken), accessId: access.id, email: access.email, expiresAt: now + config.auth.sessionDays * 86_400_000 });
    return { email: access.email };
  });
  if (!result) return { ok: false };
  const jar = await cookies();
  jar.set(cookieName, sessionToken, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: config.auth.sessionDays * 86_400 });
  return { ok: true, email: result.email };
}

export async function approveAccess(token: string, approve: boolean, origin: string, locale: string) {
  const tokenHash = hash(token);
  const result = await updateState((state) => {
    const access = state.accesses.find((item) => item.approvalHash === tokenHash && item.status === "pending");
    if (!access || !access.approvalExpiresAt || access.approvalExpiresAt < Date.now()) return "invalid" as const;
    access.approvalHash = undefined;
    access.approvalExpiresAt = undefined;
    if (!approve) { access.status = "denied"; return "denied" as const; }
    access.status = "approved";
    const verificationToken = randomToken();
    access.verificationHash = hash(verificationToken);
    access.verificationExpiresAt = expiry();
    return { status: "approved" as const, email: access.email, verificationUrl: `${origin}/api/auth/verify?token=${verificationToken}&locale=${locale}` };
  });
  if (typeof result === "string") return result;
  const t = await getTranslations({ locale, namespace: "AuthEmail" });
  await emailService().send(result.email, t("approvedVerificationSubject"), t("approvedVerificationBody", { minutes: config.auth.linkExpiryMinutes }), { verificationUrl: result.verificationUrl });
  return result.status;
}

export async function revokeAccess(token: string) {
  const tokenHash = hash(token);
  return updateState((state) => {
    const access = state.accesses.find((item) => item.revokeHash === tokenHash && item.status !== "revoked");
    if (!access) return false;
    access.status = "revoked";
    state.sessions = state.sessions.filter((session) => session.accessId !== access.id);
    return true;
  });
}

export async function currentMember(): Promise<{ email: string; orgName: string } | null> {
  const jar = await cookies();
  const value = jar.get(cookieName)?.value;
  if (!value) return null;
  const state = await readAuthState();
  const session: SessionRecord | undefined = state.sessions.find((item) => item.id === hash(value) && item.expiresAt > Date.now());
  const access = session && state.accesses.find((item) => item.id === session.accessId && item.status === "approved");
  return session && access ? { email: session.email, orgName: access.orgName } : null;
}

export async function signOut() {
  const jar = await cookies();
  const value = jar.get(cookieName)?.value;
  if (value) await updateState((state) => { state.sessions = state.sessions.filter((session) => session.id !== hash(value)); });
  jar.delete(cookieName);
}
