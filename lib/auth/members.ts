import "server-only";
import { config } from "@/lib/config";
import { findMemberOrgByEmail } from "@/lib/airtable";
import type { Member, MemberRepository } from "./types";

class MockMemberRepository implements MemberRepository {
  async findByEmail(email: string): Promise<Member | null> {
    // The demo addresses only work on your computer, never on a hosted site.
    if (process.env.NODE_ENV !== "development") return null;
    const wanted = email.trim().toLowerCase();
    if ((config.development.mockMemberEmails as readonly string[]).includes(wanted)) return { id: "mock-member", name: "Demo Member Organization", email: wanted, isMember: true };
    if ((config.development.mockNonMemberEmails as readonly string[]).includes(wanted)) return { id: "mock-guest", name: "Demo Guest Organization", email: wanted, isMember: false };
    return null;
  }
}

class AirtableMemberRepository implements MemberRepository {
  async findByEmail(email: string): Promise<Member | null> {
    const normalized = email.trim().toLowerCase();
    const org = await findMemberOrgByEmail(normalized);
    return org ? { ...org, email: normalized, isMember: true } : null;
  }
}

/**
 * Extra addresses treated as members of a test organization, from AUTH_TEST_MEMBER_EMAILS.
 * Only on your computer and on Vercel preview links, never on the production site, so the team
 * can test sign-in with their own inbox (their email isn't in RIL's mapping table).
 */
function testMember(email: string): Member | null {
  const allowed = process.env.NODE_ENV === "development" || process.env.VERCEL_ENV === "preview";
  const list = (process.env.AUTH_TEST_MEMBER_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return allowed && list.includes(email) ? { id: "test-member", name: "Test Member Organization", email, isMember: true } : null;
}

export function memberRepository(): MemberRepository {
  const real = config.auth.provider === "airtable" ? new AirtableMemberRepository() : new MockMemberRepository();
  return {
    findByEmail: async (email) => testMember(email.trim().toLowerCase()) ?? real.findByEmail(email),
  };
}
