"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import styles from "./LanguageSwitcher.module.css";

export default function LanguageSwitcher() {
  const t = useTranslations("Header");
  const languageName = useTranslations("Languages");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  function changeLanguage(nextLocale: Locale) {
    if (isPending || nextLocale === locale) return;

    const href = pathname + window.location.search + window.location.hash;
    startTransition(() => {
      router.replace(href, { locale: nextLocale, scroll: false });
    });
  }

  return (
    <div
      className={styles.switcher}
      role="group"
      aria-label={t("language")}
      aria-busy={isPending}
    >
      {routing.locales.map((language) => (
        <button
          key={language}
          type="button"
          lang={language}
          aria-label={languageName(language)}
          aria-pressed={locale === language}
          disabled={isPending}
          className={styles.language}
          onClick={() => changeLanguage(language)}
        >
          {language.toUpperCase()}
        </button>
      ))}
      <span className={styles.status} role="status">
        {isPending ? t("languageChanging") : ""}
      </span>
    </div>
  );
}
