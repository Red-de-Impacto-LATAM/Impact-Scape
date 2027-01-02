import { routing } from "@/i18n/routing";
import { DATA_REQUEST_QUESTIONS, type DataRequestAnswers } from "./data-request-questions";
import { NEED_OPTIONS, SOURCES, type Need, type Source } from "./options";
import { fieldProblem, questionProblem } from "./rules";

// Fields both forms share.
type Common = {
  name: string;
  organization: string;
  email: string;
  language: string;
};

/** "Contact us": a need picked from a list and a free message. */
export type ContactFormInput = Common & {
  source: "contact";
  need: Need;
  message: string;
};

/** "Request more data": optional phone plus the answers to DATA_REQUEST_QUESTIONS. */
export type DataRequestInput = Common & {
  source: "data-request";
  /** Empty string when the visitor left it blank. */
  phone: string;
  answers: DataRequestAnswers;
};

/** What the senders (Airtable, email) receive. Narrow on `source` to know the shape. */
export type ContactInput = ContactFormInput | DataRequestInput;

export type ValidationResult =
  | { ok: true; data: ContactInput }
  // "spam" = the hidden honeypot field was filled. Callers pretend success and send nothing.
  | { ok: false; reason: "invalid" | "spam"; fields?: string[] };

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function validateContact(body: unknown): ValidationResult {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  if (text(b.website) !== "") return { ok: false, reason: "spam" };

  // Which form sent this. Missing means "contact" (the original form); anything else is rejected.
  const rawSource = text(b.source) || "contact";
  if (!(SOURCES as readonly string[]).includes(rawSource)) {
    return { ok: false, reason: "invalid", fields: ["source"] };
  }
  const source = rawSource as Source;

  const name = text(b.name);
  const organization = text(b.organization);
  const email = text(b.email);
  const language = text(b.language);

  const bad: string[] = [];
  if (fieldProblem("name", name)) bad.push("name");
  if (fieldProblem("organization", organization)) bad.push("organization");
  if (fieldProblem("email", email)) bad.push("email");

  const common: Common = {
    name,
    organization,
    email,
    language: (routing.locales as readonly string[]).includes(language)
      ? language
      : routing.defaultLocale,
  };

  if (source === "data-request") {
    const phone = text(b.phone);
    if (fieldProblem("phone", phone)) bad.push("phone");

    const answers = {} as DataRequestAnswers;
    for (const question of DATA_REQUEST_QUESTIONS) {
      const answer = text(b[question.key]);
      if (questionProblem(question, answer)) bad.push(question.key);
      answers[question.key] = answer;
    }
    if (bad.length) return { ok: false, reason: "invalid", fields: bad };
    return { ok: true, data: { ...common, source, phone, answers } };
  }

  const need = text(b.need);
  const message = text(b.message);
  if (!(NEED_OPTIONS as readonly string[]).includes(need)) bad.push("need");
  if (fieldProblem("message", message)) bad.push("message");
  if (bad.length) return { ok: false, reason: "invalid", fields: bad };
  return { ok: true, data: { ...common, source, need: need as Need, message } };
}
