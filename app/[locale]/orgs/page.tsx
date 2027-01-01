import EcosystemFooter from "@/components/EcosystemFooter";
import { roleLabel } from "@/lib/ui/role-label";
import OrganizationFilters from "@/components/OrganizationFilters";
import OrganizationCard from "@/components/OrganizationCard";
import EcosystemNav from "@/components/EcosystemNav";
import { demoOrganizations } from "@/lib/demo/organizations";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getOrgs } from "@/lib/airtable";
import styles from "./page.module.css";

const roleColors: Record<string, string> = {
  "Professional Services": "#ffbc00",
  "Incubators & Accelerators": "#65b045",
  "Impact Investors": "#00b8e4",
  "Ecosystem Builders": "#ed752b",
  "Workspaces & Infrastructure": "#470080",
  "Research & Knowledge": "#f20a91",
};

export default async function OrgsPage({
  params,
  searchParams,
}: PageProps<"/[locale]/orgs">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("Orgs");
  const roleText = await getTranslations("Roles");
  const demo = await getTranslations("Demo");
  const isDemo =
    process.env.NODE_ENV === "development" &&
    process.env.LOCAL_ORG_DEMO === "true";
  const query = await searchParams;
  const search = typeof query.q === "string" ? query.q.trim() : "";
  const selectedRole = typeof query.role === "string" ? query.role : "";

  let organizations: Awaited<ReturnType<typeof getOrgs>>;

  try {
    organizations = isDemo ? demoOrganizations : await getOrgs();
  } catch {
    return (
      <main className={styles.main}>
        <h1>{t("title")}</h1>
        <p role="alert">{t("loadError")}</p>
      </main>
    );
  }

  const roles = Array.from(
    new Set(organizations.flatMap((org) => org.role))
  ).sort((a, b) => a.localeCompare(b, locale));

  const filtered = organizations.filter((org) => {
    const matchesSearch = org.name
      .toLocaleLowerCase(locale)
      .includes(search.toLocaleLowerCase(locale));
    return matchesSearch && (!selectedRole || org.role.includes(selectedRole));
  });

  const groups = selectedRole
    ? [selectedRole]
    : Array.from(new Set(filtered.flatMap((org) => org.role)));

  const panels = groups
    .map((role) => ({
      role,
      organizations: filtered.filter((org) => org.role.includes(role)),
    }))
    .sort((a, b) => b.organizations.length - a.organizations.length);

  const ungrouped = filtered.filter((org) => org.role.length === 0);

  if (!selectedRole && ungrouped.length > 0) {
    panels.push({ role: "", organizations: ungrouped });
  }

  return (
    <>
      <EcosystemNav />
      <main className={styles.main}>
      {isDemo && <p className={styles.demoNotice}>{demo("notice")}</p>}
      <div className={styles.heading}>
        <div>
          <h1>{t("landscapeTitle")}</h1>
          <p className={styles.subtitle}>{t("landscapeDescription")}</p>
        </div>
        <p aria-live="polite">
          {t("results", { count: filtered.length })}
        </p>
      </div>

      <OrganizationFilters
        search={search}
        selectedRole={selectedRole}
        roles={roles}
        organizations={organizations.map(({ name, role }) => ({ name, role }))}
      />

      {filtered.length === 0 ? (
        <p className={styles.empty}>{t("noResults")}</p>
      ) : (
        <div className={styles.panels}>
          {panels.map((panel, index) => (
            <section
              key={panel.role || "unassigned"}
              className={styles.panel}
              aria-labelledby={`role-heading-${index}`}
            >
              <div className={styles.panelHeading}>
                <h2 id={`role-heading-${index}`}>
                  <span
                    className={styles.dot}
                    style={{ backgroundColor: roleColors[panel.role] ?? "var(--navy)" }}
                    aria-hidden="true"
                  />
                  {panel.role ? roleLabel(panel.role, roleText) : t("title")}
                </h2>
                
                <div className={styles.panelActions}>
                  <span>{panel.organizations.length}</span>
                  {!selectedRole && panel.role && (
                    <Link
                      href={{
                        pathname: "/orgs",
                        query: { ...(search ? { q: search } : {}), role: panel.role },
                      }}
                      aria-label={t("viewRole", { role: roleLabel(panel.role, roleText) })}
                    >
                      {t("viewAll")}
                    </Link>
                  )}
                </div>
              </div>

              <div className={styles.organizations}>
                
                {panel.organizations
                  .slice(0, selectedRole || !panel.role ? undefined : 8)
                  .map((org) => (
                    <OrganizationCard key={org.id} organization={org} />
                  ))}
                {!selectedRole && panel.role && panel.organizations.length > 8 && (
                  <Link
                    href={{
                      pathname: "/orgs",
                      query: { ...(search ? { q: search } : {}), role: panel.role },
                    }}
                    className={styles.moreTile}
                    aria-label={t("moreInRole", {
                      count: panel.organizations.length - 8,
                      role: roleLabel(panel.role, roleText),
                    })}
                  >
                    +{panel.organizations.length - 8}
                  </Link>
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
      <EcosystemFooter />
    </>
  );
}
