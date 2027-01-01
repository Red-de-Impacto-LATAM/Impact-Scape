"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./LoginExperience.module.css";

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}

function GuestIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function JoinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21c0-4 3-7 7-7m9 0v6m-3-3h6" />
    </svg>
  );
}

export default function LoginExperience({ locale, status, showMockMailbox }: { locale: string; status?: string; showMockMailbox: boolean }) {
  const t = useTranslations("Login");
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState(status ? t(status in { "invalid-link": 1, "signed-out": 1, "unauthorized": 1 } ? status : "signed-out") : "");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setNotice("");
    try {
      const response = await fetch("/api/auth/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, locale }) });
      const result = await response.json() as { status: string };
      setNotice(t(result.status));
    } catch {
      setNotice(t("unavailable"));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.panel} aria-labelledby="login-title">
        <div className={styles.intro}>
          <span className={styles.eyebrow}>{t("eyebrow")}</span>
          <h1 id="login-title">{t("title")}</h1>
          <p>{t("intro")}</p>
        </div>

        <div className={styles.choices}>
          <section className={`${styles.choice} ${styles.memberChoice}`}>
            <div className={`${styles.icon} ${styles.memberIcon}`}><PersonIcon /></div>
            <h2>{t("memberTitle")}</h2>
            <p>{t("memberDescription")}</p>
            <form className={styles.form} onSubmit={handleSubmit}>
              <label htmlFor="member-email">{t("emailLabel")}</label>
              <input
                id="member-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder={t("emailPlaceholder")}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setNotice("");
                }}
                required
              />
              <button className={styles.primaryButton} type="submit" disabled={pending}>{pending ? t("sending") : t("sendLink")}</button>
              {notice && <p className={styles.previewMessage} role="status">{notice}</p>}
              {showMockMailbox && (
                <p className={styles.mailboxLink}>
                  {t("mailboxHelp")} <a href="/api/dev/mailbox" target="_blank" rel="noopener noreferrer">{t("openMailbox")}</a>
                </p>
              )}
            </form>
          </section>

          <section className={styles.choice}>
            <div className={styles.icon}><GuestIcon /></div>
            <h2>{t("guestTitle")}</h2>
            <p>{t("guestDescription")}</p>
            <Link className={styles.secondaryButton} href="/orgs">{t("continueGuest")}</Link>
          </section>

          <section className={styles.choice}>
            <div className={`${styles.icon} ${styles.joinIcon}`}><JoinIcon /></div>
            <h2>{t("joinTitle")}</h2>
            <p>{t("joinDescription")}</p>
            <a
              className={styles.outlineButton}
              href="https://redimpacto.fillout.com/t/qfUaYpZ7phus"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("joinAction")}
            </a>
          </section>
        </div>

        <p className={styles.backLink}><Link href="/">{t("backHome")}</Link></p>
      </section>
    </main>
  );
}
