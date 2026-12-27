import "server-only";
import { config } from "@/lib/config";
import { findOrgByEmail } from "@/lib/airtable";
import type { Member, MemberRepository } from "./types";

class MockMemberRepository implements MemberRepository {
  async findByEmail(email: string): Promise<Member | null> {
    const wanted = email.trim().toLowerCase();
    if ((config.development.mockMemberEmails as readonly string[]).includes(wanted)) return { id: "mock-member", name: "Demo Member Organization", email: wanted, isMember: true };
    if ((config.development.mockNonMemberEmails as readonly string[]).includes(wanted)) return { id: "mock-guest", name: "Demo Guest Organization", email: wanted, isMember: false };
    return null;
  }
}

class AirtableMemberRepository implements MemberRepository {
  async findByEmail(email: string): Promise<Member | null> {
    const record = await findOrgByEmail(email);
    return record ? { ...record, email: email.trim().toLowerCase() } : null;
  }
}

export function memberRepository(): MemberRepository {
  return config.auth.provider === "airtable" ? new AirtableMemberRepository() : new MockMemberRepository();
}
