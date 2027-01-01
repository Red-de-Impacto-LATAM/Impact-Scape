import "server-only";
import { Resend } from "resend";
import { config } from "@/lib/config";
import type { OutgoingEmail } from "./types";

// Sign-in emails go through Resend, with the same RESEND_API_KEY and EMAIL_FROM as the contact form
// (lib/contact/email.ts). Without RESEND_API_KEY in local development, emails are kept in memory
// instead and shown at /api/dev/mailbox, so you can test without sending anything.

const memory = globalThis as unknown as { __devOutbox?: (OutgoingEmail & { sentAt: string })[] };
export const devOutbox = () => (memory.__devOutbox ??= []);

export async function sendAuthEmail(email: OutgoingEmail): Promise<void> {
  if (config.auth.emailProvider === "mock") {
    if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY is missing");
    devOutbox().unshift({ ...email, sentAt: new Date().toISOString() });
    console.log(`[dev mailbox] To ${email.to}: ${email.subject}\n${email.text}`);
    return;
  }

  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM is missing");
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from,
    to: email.to.split(",").map((s) => s.trim()),
    replyTo: email.replyTo,
    subject: email.subject,
    html: email.html,
    text: email.text,
  });
  if (error) {
    console.error("Resend sign-in email failed:", error);
    throw new Error(error.message);
  }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Simple email: a paragraph and, if given, one button. */
export function emailBody(paragraphs: string[], button?: { label: string; url: string }) {
  const html =
    paragraphs.map((p) => `<p style="font:16px/1.5 sans-serif">${esc(p)}</p>`).join("") +
    (button
      ? `<p><a href="${esc(button.url)}" style="display:inline-block;padding:12px 20px;background:#1f4e79;color:#fff;border-radius:6px;font:16px sans-serif;text-decoration:none">${esc(button.label)}</a></p>` +
        `<p style="font:13px sans-serif;color:#555">${esc(button.url)}</p>`
      : "");
  const text = [...paragraphs, ...(button ? [`${button.label}: ${button.url}`] : [])].join("\n\n");
  return { html, text };
}
