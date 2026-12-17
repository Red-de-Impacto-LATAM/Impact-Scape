import { use } from "react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";

// Member view: only signed-in members (email login task adds the check).
// RIL's Power BI dashboard is embedded here.
export default function MembersPage({ params }: PageProps<"/[locale]/members">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Members");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("placeholder")}</p>
    </main>
  );
}
