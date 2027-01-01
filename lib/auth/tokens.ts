import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Signed tokens for the sign-in link and the session cookie. Nothing is stored on the server:
// the token carries its own data and an HMAC signature made with AUTH_SECRET, so it can't be
// changed or made up without the secret. Changing AUTH_SECRET signs everyone out.

type Purpose = "login" | "session";
export type TokenData = { purpose: Purpose; email: string; orgId: string; orgName: string; issuedAt: number; expiresAt: number };

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters.");
  }
  return value;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function createToken(data: Omit<TokenData, "issuedAt" | "expiresAt">, lifetimeMs: number, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ ...data, issuedAt: now, expiresAt: now + lifetimeMs })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/** The token's data if the signature is right, it is for this purpose and it hasn't expired. Otherwise null. */
export function readToken(token: string | undefined, purpose: Purpose, now = Date.now()): TokenData | null {
  if (!token) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as TokenData;
    if (data.purpose !== purpose || typeof data.email !== "string" || !(data.expiresAt > now)) return null;
    return data;
  } catch {
    return null;
  }
}
