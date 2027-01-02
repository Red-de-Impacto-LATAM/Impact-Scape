import { use } from "react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import RequestDataBanner from "@/components/RequestDataBanner";
import { config } from "@/lib/config";

// Map views task: the ecosystem map views (by role, country, offering...) go here.
export default function OrgsPage({ params }: PageProps<"/[locale]/orgs">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Orgs");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("placeholder")}</p>
      <RequestDataBanner target={config.contact.target} />
    </main>
  );
}
