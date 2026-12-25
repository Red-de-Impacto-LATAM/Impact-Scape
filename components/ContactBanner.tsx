"use client";

import { useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { NEEDS, type NeedKey } from "@/lib/contact/options";
import styles from "./ContactBanner.module.css";

export type ContactTarget = "airtable" | "email" | "both";

const ENDPOINTS: Record<ContactTarget, string> = {
  airtable: "/api/contact/airtable",
  email: "/api/contact/email",
  both: "/api/contact",
};

type Status = "idle" | "sending" | "sent" | "error";

// The "Contact us" banner and its form. `target` decides where the message goes.
export default function ContactBanner({ target }: { target: ContactTarget }) {
  const t = useTranslations("Contact");
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [errorKey, setErrorKey] = useState<"send" | "invalid">("send");

  function open() {
    setStatus("idle");
    dialog.current?.showModal();
  }
  const close = () => dialog.current?.close();

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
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
            <form className={styles.form} onSubmit={onSubmit}>
              <div className={styles.row}>
                <label>
                  {t("name")}
                  <input name="name" placeholder={t("namePlaceholder")} maxLength={120} required />
                </label>
                <label>
                  {t("organization")}
                  <input name="organization" placeholder={t("organizationPlaceholder")} maxLength={160} required />
                </label>
              </div>
              <div className={styles.row}>
                <label>
                  {t("email")}
                  <input name="email" type="email" placeholder={t("emailPlaceholder")} maxLength={200} required />
                </label>
                <label>
                  {t("need")}
                  <select name="need" defaultValue="" required>
                    <option value="" disabled>{t("needPlaceholder")}</option>
                    {(Object.keys(NEEDS) as NeedKey[]).map((key) => (
                      <option key={key} value={NEEDS[key]}>{t(`needs.${key}`)}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                {t("message")}
                <textarea name="message" rows={4} placeholder={t("messagePlaceholder")} maxLength={4000} required />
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
