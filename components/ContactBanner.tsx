"use client";

import { useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { NEEDS, type NeedKey } from "@/lib/contact/options";
import { MAX_LENGTH, fieldProblem, type ContactField, type FieldProblem } from "@/lib/contact/rules";
import styles from "./ContactBanner.module.css";

export type ContactTarget = "airtable" | "email" | "both";

const ENDPOINTS: Record<ContactTarget, string> = {
  airtable: "/api/inquiries/airtable",
  email: "/api/inquiries/email",
  both: "/api/inquiries",
};

type Status = "idle" | "sending" | "sent" | "error";
type FieldErrors = Partial<Record<ContactField, FieldProblem | "needRequired">>;
const FIELDS: ContactField[] = ["name", "organization", "email", "need", "message"];

// The "Contact us" banner and its form. `target` decides where the message goes.
export default function ContactBanner({ target }: { target: ContactTarget }) {
  const t = useTranslations("Contact");
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [errorKey, setErrorKey] = useState<"send" | "invalid">("send");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Check one field; the message shows under it and the box is highlighted.
  function check(field: ContactField, value: unknown): FieldProblem | "needRequired" | undefined {
    const problem = fieldProblem(field, value);
    return problem === "required" && field === "need" ? "needRequired" : problem ?? undefined;
  }
  function validateField(field: ContactField, value: unknown) {
    setFieldErrors((prev) => ({ ...prev, [field]: check(field, value) }));
  }

  function open() {
    setStatus("idle");
    setFieldErrors({});
    dialog.current?.showModal();
  }
  const close = () => dialog.current?.close();

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    // Check every field first; stop and show what is wrong under each box.
    const found: FieldErrors = {};
    for (const field of FIELDS) {
      const problem = check(field, data[field]);
      if (problem) found[field] = problem;
    }
    setFieldErrors(found);
    const first = FIELDS.find((f) => found[f]);
    if (first) {
      setStatus("idle");
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setStatus("sending");
    // Dev-only: ?simulate=fail in the page URL fakes a failed send (the server ignores it in production).
    const simulate = new URLSearchParams(window.location.search).get("simulate");
    try {
      const res = await fetch(ENDPOINTS[target], {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(simulate ? { "x-simulate": simulate } : {}),
        },
        body: JSON.stringify({ ...data, language: locale }),
      });
      if (!res.ok) {
        if (res.status === 400) {
          // The server disagreed with a field: show it under that box too.
          const body = await res.json().catch(() => null);
          const bad: ContactField[] = (body?.fields ?? []).filter((f: string): f is ContactField => FIELDS.includes(f as ContactField));
          if (bad.length) {
            setFieldErrors(Object.fromEntries(bad.map((f) => [f, f === "need" ? "needRequired" : "required"])));
          }
        }
        setErrorKey(res.status === 400 ? "invalid" : "send");
        setStatus("error");
        return;
      }
      form.reset();
      setStatus("sent");
    } catch {
      setErrorKey("send");
      setStatus("error");
    }
  }

  // Shared attributes: red highlight + link to the message + re-check on blur and while fixing.
  function a(field: ContactField) {
    const hasError = !!fieldErrors[field];
    return {
      "aria-invalid": hasError,
      "aria-describedby": hasError ? `err-${field}-${target}` : undefined,
      className: hasError ? styles.invalid : undefined,
      onBlur: (e: { target: { value: string } }) => validateField(field, e.target.value),
      onChange: (e: { target: { value: string } }) => { if (fieldErrors[field]) validateField(field, e.target.value); },
    };
  }
  function errorFor(field: ContactField) {
    const problem = fieldErrors[field];
    return problem ? (
      <span id={`err-${field}-${target}`} className={styles.fieldError}>{t(`fieldErrors.${problem}`)}</span>
    ) : null;
  }

  return (
    <>
      <div className={styles.banner}>
        <h3>
          {t("bannerTitle")} <span>{t("bannerAccent")}</span>
        </h3>
        <button type="button" className={styles.bannerBtn} onClick={open}>
          {t("open")}
        </button>
      </div>

      <dialog ref={dialog} className={styles.dialog} aria-labelledby={`contact-title-${target}`}>
        <button type="button" className={styles.close} onClick={close} aria-label={t("close")}>
          ×
        </button>

        {status === "sent" ? (
          <div className={styles.done} role="status">
            <div className={styles.tick} aria-hidden="true">✓</div>
            <h2>{t("sentTitle")}</h2>
            <p>{t("sentText")}</p>
            <button type="button" className={styles.primary} onClick={close}>
              {t("close")}
            </button>
          </div>
        ) : (
          <>
            <div className={styles.head}>
              <h2 id={`contact-title-${target}`}>{t("title")}</h2>
              <p>{t("intro")}</p>
            </div>
            <form className={styles.form} onSubmit={onSubmit} noValidate>
              <div className={styles.row}>
                <label>
                  {t("name")}
                  <input name="name" placeholder={t("namePlaceholder")} maxLength={MAX_LENGTH.name} {...a("name")} />
                  {errorFor("name")}
                </label>
                <label>
                  {t("organization")}
                  <input name="organization" placeholder={t("organizationPlaceholder")} maxLength={MAX_LENGTH.organization} {...a("organization")} />
                  {errorFor("organization")}
                </label>
              </div>
              <div className={styles.row}>
                <label>
                  {t("email")}
                  <input name="email" type="email" placeholder={t("emailPlaceholder")} maxLength={MAX_LENGTH.email} {...a("email")} />
                  {errorFor("email")}
                </label>
                <label>
                  {t("need")}
                  <select name="need" defaultValue="" {...a("need")}>
                    <option value="" disabled>{t("needPlaceholder")}</option>
                    {(Object.keys(NEEDS) as NeedKey[]).map((key) => (
                      <option key={key} value={NEEDS[key]}>{t(`needs.${key}`)}</option>
                    ))}
                  </select>
                  {errorFor("need")}
                </label>
              </div>
              <label>
                {t("message")}
                <textarea name="message" rows={4} placeholder={t("messagePlaceholder")} maxLength={MAX_LENGTH.message} {...a("message")} />
                {errorFor("message")}
              </label>
              {/* Honeypot: hidden from people, bots fill it in and get ignored. */}
              <input name="website" className={styles.trap} tabIndex={-1} autoComplete="off" aria-hidden="true" />

              {status === "error" && (
                <p className={styles.error} role="alert">
                  {t(errorKey === "invalid" ? "errorInvalid" : "errorSend")}
                </p>
              )}

              <div className={styles.actions}>
                <button type="submit" className={styles.primary} disabled={status === "sending"}>
                  {status === "sending" ? t("sending") : status === "error" ? t("retry") : t("send")}
                </button>
                <button type="button" className={styles.ghost} onClick={close}>
                  {t("cancel")}
                </button>
              </div>
            </form>
          </>
        )}
      </dialog>
    </>
  );
}
