export const reasons = ["partnership", "funding", "research", "services", "other"] as const;
export const meetingTimes = ["nextMonth", "nextThreeMonths", "noRush"] as const;
export const maxRequesterNameLength = 120;
export const maxEmailLength = 254;
export const maxDetailsLength = 3000;

export type RequestField = "requesterName" | "email" | "phone" | "reason" | "meetingTime" | "details" | "consent";
type FieldError = Exclude<RequestField, "email"> | "requesterNameLength" | "emailRequired" | "emailInvalid" | "detailsLength";
export type RequestErrors = Partial<Record<RequestField, FieldError>>;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function isValidEmail(email: string) {
  const [localPart, domain, extra] = email.split("@");
  const labels = domain?.split(".") ?? [];
  return email.length <= maxEmailLength && localPart.length <= 64 && extra === undefined &&
    /^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]+$/i.test(localPart) &&
    !localPart.startsWith(".") && !localPart.endsWith(".") && !localPart.includes("..") &&
    labels.length > 1 && labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

export function validateConnectionRequest(input: Record<string, unknown>) {
  const requesterName = text(input.requesterName);
  const email = text(input.email);
  const phoneInput = text(input.phone);
  const phone = phoneInput.replace(/[\s().-]/g, "");
  const reason = reasons.find((option) => option === input.reason);
  const meetingTime = meetingTimes.find((option) => option === input.meetingTime);
  const details = text(input.details);
  const errors: RequestErrors = {};

  if (!requesterName) errors.requesterName = "requesterName";
  else if (requesterName.length > maxRequesterNameLength) errors.requesterName = "requesterNameLength";
  if (!email) errors.email = "emailRequired";
  else if (!isValidEmail(email)) errors.email = "emailInvalid";
  if (
    (input.phone != null && typeof input.phone !== "string") ||
    (phoneInput && !/^\+?[0-9]{7,15}$/.test(phone))
  ) errors.phone = "phone";
  if (!reason) errors.reason = "reason";
  if (!meetingTime) errors.meetingTime = "meetingTime";
  if (!details) errors.details = "details";
  else if (details.length > maxDetailsLength) errors.details = "detailsLength";
  if (input.consent !== true) errors.consent = "consent";

  if (!reason || !meetingTime || Object.keys(errors).length) {
    return { ok: false, errors } as const;
  }

  return { ok: true, values: { requesterName, email, phone, reason, meetingTime, details, consent: true } } as const;
}
