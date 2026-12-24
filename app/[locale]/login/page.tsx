import { use } from "react";
import { setRequestLocale } from "next-intl/server";
import LoginExperience from "@/components/LoginExperience";

export default function LoginPage({ params }: PageProps<"/[locale]/login">) {
  const { locale } = use(params);
  setRequestLocale(locale);

  return <LoginExperience />;
}
