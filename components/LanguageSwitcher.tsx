"use client";

import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

const labels: Record<Locale, string> = { es: "ES", en: "EN", pt: "PT" };

// Switches language and stays on the same page. The translations task styles this.
export default function LanguageSwitcher() {
  const t = useTranslations("Header");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();

  return (
    <select
      aria-label={t("language")}
      value={locale}
      onChange={(e) =>
        router.replace(
          // @ts-expect-error -- pathname and params always match the current route
          { pathname, params },
          { locale: e.target.value as Locale }
        )
      }
    >
      {routing.locales.map((l) => (
        <option key={l} value={l}>
          {labels[l]}
        </option>
      ))}
    </select>
  );
}
