export type Member = { id: string; name: string; email: string; isMember: boolean };

export interface MemberRepository {
  findByEmail(email: string): Promise<Member | null>;
}

export type AccessStatus = "pending" | "approved" | "revoked";

export type AccessRow = {
  id: string;
  email: string;
  organization: string;
  organizationId: string;
  status: AccessStatus;
  lastSignIn: number | null;
};

/** Where "who may sign in" is kept: RIL's Member access table, or memory for local tests. */
export interface AccessStore {
  find(email: string): Promise<AccessRow | null>;
  createPending(input: { email: string; organization: string; organizationId: string; language: string }): Promise<void>;
  markSignedIn(id: string, at: number): Promise<void>;
  /** Link for RIL to open the list of requests, if there is one. */
  adminUrl(): string | null;
}

export type OutgoingEmail = { to: string; subject: string; text: string; html: string; replyTo?: string };
