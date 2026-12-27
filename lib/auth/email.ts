import "server-only";
import { config } from "@/lib/config";
import { addOutboxEmail } from "./store";
import type { EmailService } from "./types";

class MockEmailService implements EmailService {
  async send(to: string, subject: string, text: string, links: Record<string, string> = {}) {
    await addOutboxEmail({ to, subject, text, links });
  }
}

export function emailService(): EmailService {
  if (config.auth.emailProvider === "resend") {
    throw new Error("Resend is selected but no production email transport is configured yet.");
  }
  return new MockEmailService();
}
