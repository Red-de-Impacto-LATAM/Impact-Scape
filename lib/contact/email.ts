import "server-only";
import { Resend } from "resend";
import { getTranslations } from "next-intl/server";
import { DATA_REQUEST_QUESTIONS } from "./data-request-questions";
import type { ContactInput } from "./validate";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Emails RIL's team. The visitor's address is set as reply-to, so "Reply" answers them directly.
export async function sendContactEmail(input: ContactInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = process.env.RIL_NOTIFY_EMAIL;
  if (!apiKey || !from || !to) throw new Error("Contact email env vars are missing");

  // Read by RIL staff, so always in Spanish (the default language).
  const t = await getTranslations({ locale: "es", namespace: "ContactEmail" });
  const common: [string, string][] = [
    [t("name"), input.name],
    [t("organization"), input.organization],
    [t("email"), input.email],
  ];
  const language: [string, string] = [t("language"), input.language.toUpperCase()];

  let heading: string;
  let subject: string;
  let rows: [string, string][];
  if (input.source === "contact") {
    heading = t("heading");
    subject = t("subject", { organization: input.organization });
    rows = [...common, [t("need"), input.need], language, [t("message"), input.message]];
  } else {
    const q = await getTranslations({ locale: "es", namespace: "RequestData.questions" });
    heading = t("dataHeading");
    subject = t("dataSubject", { organization: input.organization });
    rows = [
      ...common,
      ...(input.phone ? ([[t("phone"), input.phone]] as [string, string][]) : []),
      language,
      ...DATA_REQUEST_QUESTIONS.filter((question) => input.answers[question.key]).map(
        (question): [string, string] => [q(`${question.key}.label`), input.answers[question.key]],
      ),
    ];
  }

  const html =
    `<h2>${esc(heading)}</h2><table cellpadding="6">` +
    rows
      .map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`)
      .join("") +
    `</table>`;
  const textBody = rows.map(([k, v]) => `${k}: ${v}`).join("\n");

  const { error } = await new Resend(apiKey).emails.send({
    from,
    to: to.split(",").map((s) => s.trim()),
    replyTo: input.email,
    subject,
    html,
    text: textBody,
  });
  if (error) {
    console.error("Resend contact email failed:", error);
    throw new Error(error.message);
  }
}
