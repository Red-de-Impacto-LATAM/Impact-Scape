export type Member = { id: string; name: string; email: string; isMember: boolean };

export interface MemberRepository {
  findByEmail(email: string): Promise<Member | null>;
}

export type AuthRecord = {
  id: string;
  email: string;
  orgName: string;
  status: "pending" | "approved" | "denied" | "revoked";
  verificationHash?: string;
  verificationExpiresAt?: number;
  approvalHash?: string;
  approvalExpiresAt?: number;
  revokeHash: string;
  createdAt: number;
};

export type SessionRecord = { id: string; accessId: string; email: string; expiresAt: number };
export type OutboxEmail = { id: string; to: string; subject: string; text: string; createdAt: number; links: Record<string, string> };
export type AuthState = { accesses: AuthRecord[]; sessions: SessionRecord[]; outbox: OutboxEmail[] };

export interface EmailService {
  send(to: string, subject: string, text: string, links?: Record<string, string>): Promise<void>;
}
