import { use } from "react";
import { setRequestLocale } from "next-intl/server";
import ContactBanner from "@/components/ContactBanner";
import LoginExperience from "@/components/LoginExperience";
import { config } from "@/lib/config";

export default function LoginPage({ params, searchParams }: PageProps<"/[locale]/login">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const query = use(searchParams);
  return (
    <>
      <LoginExperience
        locale={locale}
        status={Array.isArray(query.status) ? query.status[0] : query.status}
        showMockMailbox={process.env.NODE_ENV !== "production" && config.auth.emailProvider === "mock"}
      />
      <ContactBanner target={config.contact.target} />
    </>
  );
}
