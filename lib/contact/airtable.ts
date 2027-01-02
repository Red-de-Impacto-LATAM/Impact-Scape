import "server-only";
import { getTranslations } from "next-intl/server";
import { createContactRecord, createDataRequestRecord } from "@/lib/airtable";
import { DATA_REQUEST_QUESTIONS } from "./data-request-questions";
import type { ContactInput, DataRequestInput } from "./validate";

export async function saveToAirtable(input: ContactInput): Promise<string> {
  if (input.source === "contact") return createContactRecord(input);
  return createDataRequestRecord(await toDataRequestRecord(input));
}

async function toDataRequestRecord(input: DataRequestInput) {
  const answers: Record<string, string> = {};
  const extra: string[] = [];

  // Staff read the table, so question text is always Spanish.
  const t = await getTranslations({ locale: "es", namespace: "RequestData.questions" });
  for (const question of DATA_REQUEST_QUESTIONS) {
    const answer = input.answers[question.key];
    if (!answer) continue;
    if (question.storage === "column") answers[question.key] = answer;
    else extra.push(`${t(`${question.key}.label`)}: ${answer}`);
  }

  return {
    name: input.name,
    organization: input.organization,
    email: input.email,
    phone: input.phone,
    language: input.language,
    answers,
    additionalAnswers: extra.join("\n"),
  };
}
