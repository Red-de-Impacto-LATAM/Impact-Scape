"use client";

import { useId, useRef, useState, type SubmitEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  maxDetailsLength,
  maxEmailLength,
  maxRequesterNameLength,
  meetingTimes,
  reasons,
  validateConnectionRequest,
  type RequestErrors,
  type RequestField,
} from "@/lib/connection-request";
import styles from "./ConnectionRequestForm.module.css";

type Props = {
  testProfile?: {
    targetId: string;
    requesterOrganization: string;
    targetOrganization: string;
  };
};

type FormStatus = "idle" | "checked" | "saving" | "saved" | "saveFailed" | "saveUnconfirmed";

export default function ConnectionRequestForm({ testProfile }: Props) {
  const t = useTranslations("ConnectionRequest");
  const language = useLocale();
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submissionId = useRef<string | null>(null);
  const submitInProgress = useRef(false);
  const [errors, setErrors] = useState<RequestErrors>({});
  const [status, setStatus] = useState<FormStatus>("idle");
  const saving = status === "saving";
  const saved = status === "saved";
  const submissionLocked = saving || saved || status === "saveUnconfirmed";

  async function submitRequest(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitInProgress.current || submissionLocked) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const result = validateConnectionRequest({ ...Object.fromEntries(data), consent: data.has("consent") });
    if (!result.ok) {
      setErrors(result.errors);
      setStatus("idle");
      // Wait for React to render the error before focusing its field.
      requestAnimationFrame(() => {
        const field = form.elements.namedItem(Object.keys(result.errors)[0]);
        if (field instanceof HTMLElement) field.focus();
      });
      return;
    }

    setErrors({});
    if (!testProfile) {
      setStatus("checked");
      return;
    }

    submitInProgress.current = true;
    setStatus("saving");
    try {
      const key = submissionId.current ??= crypto.randomUUID();
      const response = await fetch("/api/dev/connection-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...result.values, targetId: testProfile.targetId, language, submissionId: key }),
      });
      if (response.status === 201) setStatus("saved");
      else if (response.status >= 500 && response.status !== 503) setStatus("saveUnconfirmed");
      else setStatus("saveFailed");
    } catch {
      setStatus("saveUnconfirmed");
    } finally {
      submitInProgress.current = false;
    }
  }

  function fieldProps(field: RequestField) {
    return {
      id: `${id}-${field}`,
      name: field,
      "aria-invalid": errors[field] ? true : undefined,
      "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined,
      onChange: () => {
        submissionId.current = null;
        setStatus("idle");
        if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
      },
    };
  }

  function fieldError(field: RequestField) {
    const error = errors[field];
    return error && (
      <p id={`${id}-${field}-error`} className={styles.error}>{t(`errors.${error}`, {
        max: field === "details" ? maxDetailsLength : maxRequesterNameLength,
      })}</p>
    );
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  return (
    <div className={styles.request}>
      <button
        type="button"
        className={styles.primary}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus();
          dialogRef.current?.showModal();
        }}
      >
        {t("title")}
      </button>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        closedby={saving ? "none" : "any"}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description ${id}-preview`}
        onCancel={(event) => {
          if (submitInProgress.current) event.preventDefault();
        }}
        onClose={(event) => {
          event.currentTarget.querySelector("form")?.reset();
          submissionId.current = null;
          setErrors({});
          setStatus("idle");
        }}
      >
        <div className={styles.heading}>
          <button type="button" className={styles.back} onClick={closeDialog} disabled={saving}>
            <span aria-hidden="true">← </span>{t("back")}
          </button>
          <button
            type="button"
            className={styles.close}
            aria-label={t("close")}
            onClick={closeDialog}
            disabled={saving}
          >
            ×
          </button>
          <h2 id={`${id}-title`}>{t("title")}</h2>
          <p id={`${id}-description`}>{t("description")}</p>
          <p id={`${id}-preview`} className={styles.preview}>{t(testProfile ? "testMode" : "preview")}</p>
        </div>

        <form className={styles.form} method="dialog" noValidate onSubmit={submitRequest}>
          <fieldset className={styles.fields} disabled={submissionLocked}>
            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor={`${id}-requestingOrganization`}>{t("requestingOrganization")}</label>
                <input
                  id={`${id}-requestingOrganization`}
                  value={testProfile?.requesterOrganization ?? ""}
                  aria-describedby={`${id}-memberOrganizationHint`}
                  readOnly
                />
                <p id={`${id}-memberOrganizationHint`} className={styles.hint}>
                  {t(testProfile ? "testOrganizationHint" : "memberOrganizationHint")}
                </p>
              </div>
              <div className={styles.field}>
                <label htmlFor={`${id}-requesterName`}>{t("requesterName")}</label>
                <input {...fieldProps("requesterName")} autoComplete="name" maxLength={maxRequesterNameLength} required />
                {fieldError("requesterName")}
              </div>
            </div>

            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor={`${id}-email`}>{t("email")}</label>
                <input {...fieldProps("email")} type="email" autoComplete="email" maxLength={maxEmailLength} required />
                {fieldError("email")}
              </div>
              <div className={styles.field}>
                <label htmlFor={`${id}-targetOrganization`}>{t("targetOrganization")}</label>
                <input
                  id={`${id}-targetOrganization`}
                  value={testProfile?.targetOrganization ?? t("organizationUnavailable")}
                  readOnly
                />
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${id}-phone`}>{t("phone")}</label>
              <input {...fieldProps("phone")} type="tel" autoComplete="tel" />
              {fieldError("phone")}
            </div>

            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor={`${id}-reason`}>{t("reason")}</label>
                <select {...fieldProps("reason")} defaultValue="" required>
                  <option value="" disabled>{t("selectOne")}</option>
                  {reasons.map((reason) => (
                    <option key={reason} value={reason}>{t(`reasons.${reason}`)}</option>
                  ))}
                </select>
                {fieldError("reason")}
              </div>
              <div className={styles.field}>
                <label htmlFor={`${id}-meetingTime`}>{t("meetingTime")}</label>
                <select {...fieldProps("meetingTime")} defaultValue="" required>
                  <option value="" disabled>{t("selectOne")}</option>
                  {meetingTimes.map((time) => (
                    <option key={time} value={time}>{t(`meetingTimes.${time}`)}</option>
                  ))}
                </select>
                {fieldError("meetingTime")}
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${id}-details`}>{t("details")}</label>
              <textarea
                {...fieldProps("details")}
                rows={4}
                maxLength={maxDetailsLength}
                placeholder={t("detailsPlaceholder")}
                required
              />
              {fieldError("details")}
            </div>

            <div className={styles.field}>
              <label className={styles.consent} htmlFor={`${id}-consent`}>
                <input {...fieldProps("consent")} type="checkbox" required />
                {t("consent")}
              </label>
              {fieldError("consent")}
            </div>
          </fieldset>

          <div>
            <p className={styles.status} role="status">{status === "idle" ? null : t(status)}</p>
            <div className={styles.actions}>
              <button className={styles.primary} type="submit" disabled={submissionLocked}>
                {t(testProfile ? "sendTestRequest" : "checkRequest")}
              </button>
              <button className={styles.secondary} type="button" onClick={closeDialog} disabled={saving}>
                {t(saved ? "close" : "cancel")}
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </div>
  );
}
