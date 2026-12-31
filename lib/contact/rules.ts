// Field rules shared by the form (instant feedback) and the server (the real check).
// Returns the translation key under `Contact.fieldErrors`, or null when the value is fine.
export type ContactField = "name" | "organization" | "email" | "need" | "message";
export type FieldProblem = "required" | "nameInvalid" | "emailInvalid" | "tooLong";

export const MAX_LENGTH: Record<ContactField, number> = {
  name: 120,
  organization: 160,
  email: 200,
  need: 200,
  message: 4000,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function fieldProblem(field: ContactField, raw: unknown): FieldProblem | null {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) return "required";
  if (value.length > MAX_LENGTH[field]) return "tooLong";
  // A real name has at least two characters, including a letter ("1234" or "-" is not a name).
  if (field === "name" && (value.length < 2 || !/\p{L}/u.test(value))) return "nameInvalid";
  if (field === "email" && !EMAIL_RE.test(value)) return "emailInvalid";
  return null;
}
