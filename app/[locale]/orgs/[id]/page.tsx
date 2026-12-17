import { getTranslations, setRequestLocale } from "next-intl/server";

// Org profile: details, similar orgs, "contact" button (contact form task)
// and "request a connection" button for members (connection requests task).
export default async function OrgProfilePage({
  params,
}: PageProps<"/[locale]/orgs/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("OrgProfile");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("placeholder", { id })}</p>
    </main>
  );
}
