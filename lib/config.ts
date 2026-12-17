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
  },
  airtable: {
    // Field names exactly as they appear in Airtable (filled in by the Airtable backend task).
    memberField: "Miembro",
    memberValue: "Sí",
    contactEmailField: "E-mail (from Contactos)",
  },
  // Which Airtable fields each role may see. Placeholder until RIL confirms the list in writing.
  fields: {
    guest: [] as string[],
    member: [] as string[],
  },
} as const;
