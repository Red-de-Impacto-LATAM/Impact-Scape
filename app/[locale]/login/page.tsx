import { use } from "react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import ContactBanner from "@/components/ContactBanner";
import { config } from "@/lib/config";

// Email login task: email form -> Airtable member check -> sign-in link by email.
export default function LoginPage({ params }: PageProps<"/[locale]/login">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Login");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p style={{ marginBottom: 32 }}>{t("placeholder")}</p>
      <ContactBanner target={config.contact.target} />
    </main>
  );
}
