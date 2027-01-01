import { roleLabel } from "@/lib/ui/role-label";
import Button from "./Button";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./OrganizationFilters.module.css";

type Props = {
  search: string;
  selectedRole: string;
  roles: string[];
  organizations: {
    name: string;
    role: string[];
  }[];
};

export default function OrganizationFilters({
  search,
  selectedRole,
  roles,
  organizations,
}: Props) {
  const t = useTranslations("Orgs");
  const roleText = useTranslations("Roles");
  const locale = useLocale();

  return (
    <>
      <form className={styles.filters} method="get">
        <div className={styles.field}>
          <label htmlFor="organization-search">{t("search")}</label>
          <input
            id="organization-search"
            name="q"
            type="search"
            defaultValue={search}
            placeholder={t("search")}
          />
        </div>

        {selectedRole && <input type="hidden" name="role" value={selectedRole} />}

        <Button type="submit">
          {t("search")}
        </Button>

        {(search || selectedRole) && (
          <Link href="/orgs" className={styles.clear}>
            {t("clearFilters")}
          </Link>
        )}
      </form>


      <nav className={styles.roleFilters} aria-label={t("role")}>
        <Link
          href={{ pathname: "/orgs", query: search ? { q: search } : {} }}
          className={`${styles.roleChip} ${!selectedRole ? styles.selectedChip : ""}`}
          aria-current={!selectedRole ? "true" : undefined}
        >
          {t("allRoles")}
          <span>{organizations.filter((org) =>
            org.name.toLocaleLowerCase(locale).includes(search.toLocaleLowerCase(locale))
          ).length}</span>
        </Link>
        {roles.map((role) => (
          <Link
            key={role}
            href={{ pathname: "/orgs", query: { ...(search ? { q: search } : {}), role } }}
            className={`${styles.roleChip} ${selectedRole === role ? styles.selectedChip : ""}`}
            aria-current={selectedRole === role ? "true" : undefined}
          >
            {roleLabel(role, roleText)}
            <span>{organizations.filter((org) =>
              org.role.includes(role) &&
              org.name.toLocaleLowerCase(locale).includes(search.toLocaleLowerCase(locale))
            ).length}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
