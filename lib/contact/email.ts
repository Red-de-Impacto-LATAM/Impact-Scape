import "server-only";
import { Resend } from "resend";
import { getTranslations } from "next-intl/server";
import type { ContactInput } from "./validate";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Emails RIL's team. The visitor's address is set as reply-to, so "Reply" answers them directly.
export async function sendContactEmail(input: ContactInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = process.env.RIL_NOTIFY_EMAIL;
  if (!apiKey || !from || !to) throw new Error("Contact email env vars are missing");

  // Data requests get their own email layout in Step 4 of the build; fail loudly until then.
  if (input.source !== "contact") throw new Error("Data request emails are not built yet");

  // The email is read by RIL staff, so it is always in Spanish (the default language).
  const t = await getTranslations({ locale: "es", namespace: "ContactEmail" });
  const rows: [string, string][] = [
    [t("name"), input.name],
    [t("organization"), input.organization],
    [t("email"), input.email],
    [t("need"), input.need],
    [t("language"), input.language.toUpperCase()],
    [t("message"), input.message],
  ];

  const html =
    `<h2>${esc(t("heading"))}</h2><table cellpadding="6">` +
    rows
      .map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`)
      .join("") +
    `</table>`;
  const textBody = rows.map(([k, v]) => `${k}: ${v}`).join("\n");

  const { error } = await new Resend(apiKey).emails.send({
    from,
    to: to.split(",").map((s) => s.trim()),
    replyTo: input.email,
    subject: t("subject", { organization: input.organization }),
    html,
    text: textBody,
  });
  if (error) {
    console.error("Resend contact email failed:", error);
    throw new Error(error.message);
  }
}

