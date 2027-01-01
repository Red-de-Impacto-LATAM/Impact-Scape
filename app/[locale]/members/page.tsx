import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { currentMember } from "@/lib/auth/service";

// Member view: only signed-in members (email login task adds the check).
// RIL's Power BI dashboard is embedded here.
export default async function MembersPage({ params }: PageProps<"/[locale]/members">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Members");
  const member = await currentMember();
  if (!member) redirect(`/${locale}/login?status=unauthorized`);

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("placeholder")}</p>
      <p>{member.orgName}</p>
      <form action={`/api/auth/logout?locale=${locale}`} method="post"><button type="submit">{t("signOut")}</button></form>
    </main>
  );
}
