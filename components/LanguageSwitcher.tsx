"use client";

import { useTransition } from "react";
import styles from "./LanguageSwitcher.module.css";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

// Keep the current page, filters and section when changing language.
export default function LanguageSwitcher() {
  const t = useTranslations("Header");
  const languageName = useTranslations("Languages");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  return (
    <div className={styles.switcher}>
      <label htmlFor="site-language">{t("language")}</label>
      <select
        id="site-language"
        value={locale}
        disabled={isPending}
        aria-busy={isPending}
        onChange={(event) => {
          const nextLocale = event.target.value as Locale;
          // A string href retains the complete query (including repeated keys)
          // and hash; next-intl's object href only serializes pathname and query.
          const href = pathname + window.location.search + window.location.hash;
          startTransition(() => {
            router.replace(
              href,
              { locale: nextLocale, scroll: false }
            );
          });
        }}
      >
        {routing.locales.map((language) => (
          <option key={language} value={language} lang={language}>
            {languageName(language)}
          </option>
        ))}
      </select>
      <span className={styles.status} role="status">
        {isPending ? t("languageChanging") : ""}
      </span>
    </div>
  );
}
