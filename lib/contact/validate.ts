import { routing } from "@/i18n/routing";
import { NEED_OPTIONS, type Need } from "@/lib/airtable/fields";

export type ContactInput = {
  name: string;
  organization: string;
  email: string;
  need: Need;
  message: string;
  language: string;
  source: "contact";
};

export type ValidationResult =
  | { ok: true; data: ContactInput }
  // "spam" = the hidden honeypot field was filled. Callers pretend success and send nothing.
  | { ok: false; reason: "invalid" | "spam"; fields?: string[] };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function validateContact(body: unknown): ValidationResult {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  if (text(b.website) !== "") return { ok: false, reason: "spam" };

  const name = text(b.name);
  const organization = text(b.organization);
  const email = text(b.email);
  const need = text(b.need);
  const message = text(b.message);
  const language = text(b.language);

  const bad: string[] = [];
  if (!name || name.length > 120) bad.push("name");
  if (!organization || organization.length > 160) bad.push("organization");
  if (!EMAIL_RE.test(email) || email.length > 200) bad.push("email");
  if (!(NEED_OPTIONS as readonly string[]).includes(need)) bad.push("need");
  if (!message || message.length > 4000) bad.push("message");
  if (bad.length) return { ok: false, reason: "invalid", fields: bad };

  return {
    ok: true,
    data: {
      name,
      organization,
      email,
      need: need as Need,
      message,
      language: (routing.locales as readonly string[]).includes(language)
        ? language
        : routing.defaultLocale,
      source: "contact",
    },
  };
}
