// Settings RIL hasn't decided yet. Change them here, not inside feature code.

export const config = {
  auth: {
    // How long a member stays signed in after clicking the email link (RIL, Dec 28: 1 week).
    sessionDays: 7,
    // How long the sign-in link in the email works.
    linkExpiryMinutes: 15,
    // How often (seconds) a session re-checks the Member access table, so a revoke takes effect quickly.
    accessCheckSeconds: 60,
    // RIL approves a member's FIRST sign-up by hand (Status = Approved in the Member access table).
    // After that, sign-in is automatic. Setting Status = Revoked blocks the person.
    // An explicit AUTH_MEMBER_PROVIDER wins; otherwise use Airtable when configured,
    // and keep the zero-config local mock available when credentials are absent.
    provider: (process.env.AUTH_MEMBER_PROVIDER === "mock"
      ? "mock"
      : process.env.AUTH_MEMBER_PROVIDER === "airtable" || (
        Boolean(process.env.AIRTABLE_MAPPING_BASE_ID) &&
        Boolean(process.env.AIRTABLE_MAPPING_READ_TOKEN || process.env.AIRTABLE_MAPPING_TOKEN) &&
        Boolean(process.env.AIRTABLE_MAPPING_TABLE)
      ) ? "airtable" : "mock") as "mock" | "airtable",
    // Resend when RESEND_API_KEY is set. Otherwise (local only) emails go to /api/dev/mailbox.
    emailProvider: (process.env.RESEND_API_KEY ? "resend" : "mock") as "mock" | "resend",
  },
  development: {
    // Local-only fixture. Never use an organization/member address as a mock identity.
    mockMemberEmails: ["member@example.org"],
    mockNonMemberEmails: ["guest@example.org"],
    mockRilEmail: "ril@example.org",
  },
  airtable: {
    // Field names exactly as they appear in Airtable (filled in by the Airtable backend task).
    memberField: "Miembro",
    memberValue: "Sí",
    contactEmailField: "E-mail (from Contactos)",
  },
  contact: {
    // Where the "Contact us" form goes: "airtable", "email", or "both" (what RIL asked for).
    // We compare the first two with RIL at /contact-preview, then settle on one value here.
    target: "both" as "airtable" | "email" | "both",
  },
  // Which Airtable fields each role may see. Placeholder until RIL confirms the list in writing.
  fields: {
    guest: [] as string[],
    member: [] as string[],
  },
} as const;
