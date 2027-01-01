import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./OrganizationCard.module.css";

type Props = {
  children?: ReactNode;
  detailed?: boolean;
  organization: {
    id: string;
    name: string;
    logoUrl: string | null;
  };
};

export default function OrganizationCard({ organization, children, detailed = false }: Props) {
  const t = useTranslations("OrgProfile");

  return (
    <Link
      href={`/orgs/${organization.id}`}
      className={`${styles.card} ${detailed ? styles.detailed : ""}`}
      aria-label={`${organization.name} — ${t("title")}`}
    >
      {organization.logoUrl ? (
        // Airtable supplies dynamic attachment URLs.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={organization.logoUrl}
          alt=""
          width={100}
          height={48}
          loading="lazy"
        />
      ) : (
        <span className={styles.initial} aria-hidden="true">
          {organization.name.slice(0, 1)}
        </span>
      )}
      <span className={styles.name}>{organization.name}</span>
      {children}
    </Link>
  );
}
