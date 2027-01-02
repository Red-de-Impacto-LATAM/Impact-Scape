"use client";

import { useId, useState, type FormEvent, type RefObject } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Source } from "@/lib/contact/options";
import type { FieldProblem } from "@/lib/contact/rules";
import styles from "./InquiryDialog.module.css";

export type ContactTarget = "airtable" | "email" | "both";

const ENDPOINTS: Record<ContactTarget, string> = {
  airtable: "/api/inquiries/airtable",
  email: "/api/inquiries/email",
  both: "/api/inquiries",
};

export type FieldSpec = {
  name: string;
  kind: "text" | "email" | "tel" | "textarea" | "select";
  label: string;
  placeholder?: string;
  maxLength?: number;
  options?: { value: string; label: string }[];
  check: (value: string) => FieldProblem | "needRequired" | null;
};

type Status = "idle" | "sending" | "sent" | "error";
type FieldErrors = Record<string, FieldProblem | "needRequired" | undefined>;

type Props = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  target: ContactTarget;
  source: Source;
  /** Fields grouped by row: two in a row sit side by side. */
  rows: FieldSpec[][];
  texts: { title: string; intro: string; sentTitle: string; sentText: string };
};

// The modal form behind both banners. Sends JSON to the inquiries route and shows field errors,
// a confirmation or a send error.
export default function InquiryDialog({ dialogRef, target, source, rows, texts }: Props) {
  const t = useTranslations("Contact");
  const locale = useLocale();
  const titleId = useId();
  const [status, setStatus] = useState<Status>("idle");
  const [errorKey, setErrorKey] = useState<"send" | "invalid">("send");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const fields = rows.flat();
  const close = () => dialogRef.current?.close();

  function validateField(field: FieldSpec, value: string) {
    setFieldErrors((prev) => ({ ...prev, [field.name]: field.check(value) ?? undefined }));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;

    const found: FieldErrors = {};
    for (const field of fields) {
      const problem = field.check(data[field.name] ?? "");
      if (problem) found[field.name] = problem;
    }
    setFieldErrors(found);
    const first = fields.find((f) => found[f.name]);
    if (first) {
      setStatus("idle");
      form.querySelector<HTMLElement>(`[name="${first.name}"]`)?.focus();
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
        body: JSON.stringify({ ...data, source, language: locale }),
      });
      if (!res.ok) {
        if (res.status === 400) {
          const body = await res.json().catch(() => null);
          const bad: string[] = (body?.fields ?? []).filter((n: string) => fields.some((f) => f.name === n));
          if (bad.length) {
            setFieldErrors(Object.fromEntries(bad.map((n) => [n, fields.find((f) => f.name === n)?.kind === "select" ? "needRequired" : "required"])));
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

  function renderField(field: FieldSpec) {
    const problem = fieldErrors[field.name];
    const errorId = `${titleId}-${field.name}-error`;
    const common = {
      name: field.name,
      "aria-invalid": !!problem,
      "aria-describedby": problem ? errorId : undefined,
      className: problem ? styles.invalid : undefined,
      onBlur: (e: { target: { value: string } }) => validateField(field, e.target.value),
      onChange: (e: { target: { value: string } }) => { if (problem) validateField(field, e.target.value); },
    };
    return (
      <label key={field.name}>
        {field.label}
        {field.kind === "textarea" ? (
          <textarea rows={4} placeholder={field.placeholder} maxLength={field.maxLength} {...common} />
        ) : field.kind === "select" ? (
          <select defaultValue="" {...common}>
            <option value="" disabled>{field.placeholder}</option>
            {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ) : (
          <input type={field.kind} placeholder={field.placeholder} maxLength={field.maxLength} {...common} />
        )}
        {problem && <span id={errorId} className={styles.fieldError}>{t(`fieldErrors.${problem}`)}</span>}
      </label>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={() => { setStatus("idle"); setFieldErrors({}); }}
    >
      <button type="button" className={styles.close} onClick={close} aria-label={t("close")}>
        ×
      </button>

      {status === "sent" ? (
        <div className={styles.done} role="status">
          <div className={styles.tick} aria-hidden="true">✓</div>
          <h2>{texts.sentTitle}</h2>
          <p>{texts.sentText}</p>
          <button type="button" className={styles.primary} onClick={close}>
            {t("close")}
          </button>
        </div>
      ) : (
        <>
          <div className={styles.head}>
            <h2 id={titleId}>{texts.title}</h2>
            <p>{texts.intro}</p>
          </div>
          <form className={styles.form} onSubmit={onSubmit} noValidate>
            {rows.map((row) =>
              row.length > 1 ? (
                <div key={row[0].name} className={styles.row}>{row.map(renderField)}</div>
              ) : (
                renderField(row[0])
              ),
            )}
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
  );
}
