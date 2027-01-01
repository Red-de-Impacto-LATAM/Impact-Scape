import { use } from "react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import ContactBanner from "@/components/ContactBanner";

// Temporary page so RIL can compare the two versions. Removed once they choose.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function ContactPreviewPage({ params }: PageProps<"/[locale]/contact-preview">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("ContactPreview");

  return (
    <main style={{ display: "grid", gap: 32 }}>
      <h1>{t("title")}</h1>
      <section>
        <h2 style={{ marginBottom: 4 }}>{t("airtableTitle")}</h2>
        <p style={{ marginBottom: 12 }}>{t("airtableText")}</p>
        <ContactBanner target="airtable" />
      </section>
      <section>
        <h2 style={{ marginBottom: 4 }}>{t("emailTitle")}</h2>
        <p style={{ marginBottom: 12 }}>{t("emailText")}</p>
        <ContactBanner target="email" />
      </section>
    </main>
  );
}
