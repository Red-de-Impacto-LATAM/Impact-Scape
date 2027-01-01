import { audienceLabel, sdgLabel } from "@/lib/ui/profile-label";
import { countryLabel } from "@/lib/ui/country-label";
import { roleLabel } from "@/lib/ui/role-label";
import OrganizationCard from "@/components/OrganizationCard";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getOrgById, getOrgs, type Org } from "@/lib/airtable";
import { demoOrganizations } from "@/lib/demo/organizations";
import ConnectionRequestForm from "@/components/ConnectionRequestForm";
import { getConnectionRequestTestProfile } from "@/lib/connection-request-test";
import styles from "./page.module.css";

export default async function OrgProfilePage({
  params,
}: PageProps<"/[locale]/orgs/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("OrgProfile");
  const roleText = await getTranslations("Roles");
  const common = await getTranslations("Common");
  const labels = await getTranslations("ProfileDetails");
  const demo = await getTranslations("Demo");
  const profileText = await getTranslations("ProfileValues");

  const localProfile = getConnectionRequestTestProfile(
    (await headers()).get("host")
  );
  const testProfile = localProfile?.targetId === id ? localProfile : undefined;

  // Preserve the existing local connection-request test route.
  if (testProfile) {
    return (
      <main>
        <h1>{testProfile.targetOrganization}</h1>
        <ConnectionRequestForm key={id} testProfile={testProfile} />
      </main>
    );
  }

  const isDemo =
    process.env.NODE_ENV === "development" &&
    process.env.LOCAL_ORG_DEMO === "true";

  let org: Org | null;
  let organizations: Org[];

  try {
    if (isDemo) {
      organizations = demoOrganizations;
      org = organizations.find((item) => item.id === id) ?? null;
    } else {
      org = await getOrgById(id);
      organizations = org ? await getOrgs() : [];
    }
  } catch {
    return (
      <main>
        <p role="alert">{labels("loadError")}</p>
        <Link href="/orgs">{common("backToMap")}</Link>
      </main>
    );
  }

  if (!org) notFound();

  const countries = Array.from(
    new Set([...org.operatingCountries, ...(org.country ? [org.country] : [])])
  );

  const similar = organizations
    .filter((item) => item.id !== org.id)
    .map((item) => {
      const sharedRole = item.role.some((role) => org.role.includes(role));
      const sharedCountry = [...item.operatingCountries, item.country]
        .some((country) => country && countries.includes(country));
      const sharedSdg = Boolean(org.mainSdg && item.mainSdg === org.mainSdg);
      return {
        item,
        score: Number(sharedRole) * 3 + Number(sharedSdg) * 2 + Number(sharedCountry),
      };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, locale))
    .slice(0, 6);

  const rows = [
    { label: labels("countries"), values: countries.map((country) => countryLabel(country, locale)), color: styles.yellow },
    { label: labels("roles"), values: org.role.map((role) => roleLabel(role, roleText)), color: styles.purple },
    { label: labels("categories"), values: org.category.map((value) => roleLabel(value, roleText)), color: styles.pink },
    { label: labels("audience"), values: org.audience.map((value) => audienceLabel(value, profileText)), color: styles.blue },
    {
      label: labels("mainSdg"),
      values: org.mainSdg ? [sdgLabel(org.mainSdg, profileText)] : [],
      color: styles.green,
    },
    { label: labels("otherSdgs"), values: org.secondarySdgs.map((value) => sdgLabel(value, profileText)), color: styles.green },
  ].filter((row) => row.values.length > 0);

  return (
    <main className={styles.backdrop}>
      <article className={styles.profile}>
        <Link
          href="/orgs"
          className={styles.close}
          aria-label={common("close")}
        >
          ×
        </Link>

        {isDemo && <p className={styles.notice}>{demo("notice")}</p>}

        <header className={styles.heading}>
          <div className={styles.logo}>
            {org.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={org.logoUrl} alt="" width={110} height={70} />
            ) : (
              <span aria-hidden="true">{org.name.slice(0, 1)}</span>
            )}
          </div>
          <div>
            <h1>{org.name}</h1>
            <div className={styles.tags}>
              {org.role.map((role) => (
                <span key={role} className={`${styles.tag} ${styles.purple}`}>
                  {roleLabel(role, roleText)}
                </span>
              ))}
            </div>
          </div>
        </header>

        <dl className={styles.details}>
          {rows.map((row) => (
            <div key={row.label} className={styles.row}>
              <dt>{row.label}</dt>
              <dd className={styles.tags}>
                {row.values.map((value) => (
                  <span key={value} className={`${styles.tag} ${row.color}`}>
                    {value}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>

        <p className={styles.contactNote}>
          {isDemo ? labels("demoContact") : t("locked")}
        </p>
        {!isDemo && (
          <Link href="/login" className={styles.button}>
            {labels("signIn")}
          </Link>
        )}

        {similar.length > 0 && (
          <section className={styles.similar}>
            <h2>{t("similar")}</h2>
            <div className={styles.cards}>
              {similar.map(({ item }) => (
                <OrganizationCard
                  key={item.id}
                  organization={item}
                  detailed
                >
                  <span className={styles.cardRole}>{item.role.map((role) => roleLabel(role, roleText)).join(", ")}</span>
                  <span className={styles.tags}>
                    {item.operatingCountries.map((country) => (
                      <span
                        key={countryLabel(country, locale)}
                        className={`${styles.tag} ${styles.yellow}`}
                      >
                        {countryLabel(country, locale)}
                      </span>
                    ))}
                  </span>
                </OrganizationCard>
              ))}
            </div>
          </section>
        )}

        <Link href="/orgs" className={styles.back}>
          ← {common("backToMap")}
        </Link>
      </article>
    </main>
  );
}
