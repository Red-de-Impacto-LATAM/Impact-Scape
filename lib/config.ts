// Settings RIL hasn't decided yet. Change them here, not inside feature code.

export const config = {
  auth: {
    // How long a member stays signed in after clicking the email link.
    sessionDays: 14,
    // How long the sign-in link in the email works.
    linkExpiryMinutes: 15,
    // "auto": member signs in right away, RIL gets an email with a revoke button.
    // "manual": RIL gets the email first and approves before the member can sign in.
    confirmationMode: "auto" as "auto" | "manual",
    // An explicit AUTH_MEMBER_PROVIDER wins; otherwise use Airtable when configured,
    // and keep the zero-config local mock available when credentials are absent.
    provider: (process.env.AUTH_MEMBER_PROVIDER === "mock"
      ? "mock"
      : process.env.AUTH_MEMBER_PROVIDER === "airtable" || (
        Boolean(process.env.AIRTABLE_MEMBERS_BASE_ID || process.env.AIRTABLE_MAPPING_BASE_ID) &&
        Boolean(process.env.AIRTABLE_MEMBERS_READ_TOKEN || process.env.AIRTABLE_MEMBERS_TOKEN || process.env.AIRTABLE_MAPPING_READ_TOKEN || process.env.AIRTABLE_MAPPING_TOKEN) &&
        Boolean(process.env.AIRTABLE_MEMBERS_TABLE || process.env.AIRTABLE_TABLE_NAME || process.env.AIRTABLE_MAPPING_TABLE)
      ) ? "airtable" : "mock") as "mock" | "airtable",
    emailProvider: "mock" as "mock" | "resend",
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
  memberAirtable: {
    // Dedicated login table. This is separate from the Spanish ecosystem mapping fields above.
    emailField: "email",
    memberField: "member",
  },
  // Which Airtable fields each role may see. Placeholder until RIL confirms the list in writing.
  fields: {
    guest: [] as string[],
    member: [] as string[],
  },
} as const;
