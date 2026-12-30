import { headers } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ConnectionRequestForm from "@/components/ConnectionRequestForm";
import { getConnectionRequestTestProfile } from "@/lib/connection-request-test";

// Org details and similar organizations will be added by the profile task.
export default async function OrgProfilePage({
  params,
}: PageProps<"/[locale]/orgs/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("OrgProfile");
  const localProfile = getConnectionRequestTestProfile((await headers()).get("host"));
  const testProfile = localProfile?.targetId === id ? localProfile : undefined;

  return (
    <main>
      <h1>{testProfile?.targetOrganization ?? t("title")}</h1>
      {!testProfile && <p>{t("placeholder", { id })}</p>}
      <ConnectionRequestForm key={id} testProfile={testProfile} />
    </main>
  );
}
