// Field rules shared by the form (instant feedback) and the server (the real check).
// Returns the translation key under `Contact.fieldErrors`, or null when the value is fine.
import { PHONE_MAX_LENGTH, type DataRequestQuestion } from "./data-request-questions";

export type ContactField = "name" | "organization" | "email" | "need" | "message";
/** Fields both forms share, plus the optional phone of the data request. */
export type RuleField = ContactField | "phone";
export type FieldProblem = "required" | "nameInvalid" | "emailInvalid" | "phoneInvalid" | "tooLong";

export const MAX_LENGTH: Record<RuleField, number> = {
  phone: PHONE_MAX_LENGTH,
  name: 120,
  organization: 160,
  email: 200,
  need: 200,
  message: 4000,
};

// 7-15 digits, optionally with + ( ) - . and spaces, e.g. "+57 300 123 4567".
const PHONE_RE = /^\+?(?=(?:\D*\d){7,15}\D*$)[\d\s().-]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function fieldProblem(field: RuleField, raw: unknown): FieldProblem | null {
  const value = typeof raw === "string" ? raw.trim() : "";
  // The phone number is optional: empty is fine, but a filled one must look like a number.
  if (field === "phone" && !value) return null;
  if (!value) return "required";
  if (value.length > MAX_LENGTH[field]) return "tooLong";
  // A real name has at least two characters, including a letter ("1234" or "-" is not a name).
  if (field === "name" && (value.length < 2 || !/\p{L}/u.test(value))) return "nameInvalid";
  if (field === "email" && !EMAIL_RE.test(value)) return "emailInvalid";
  if (field === "phone" && !PHONE_RE.test(value)) return "phoneInvalid";
  return null;
}

/** Checks one answer of the "Request more data" form against its question definition. */
export function questionProblem(question: DataRequestQuestion, raw: unknown): FieldProblem | null {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) return question.required ? "required" : null;
  if (question.type === "select") return question.options.includes(value) ? null : "required";
  return value.length > question.maxLength ? "tooLong" : null;
}
