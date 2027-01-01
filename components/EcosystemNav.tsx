import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./EcosystemNav.module.css";

const views = ["landscape", "map", "offerings", "lifecycle", "sdgs"] as const;

export default function EcosystemNav() {
  const t = useTranslations("EcosystemNav");

  return (
    <nav className={styles.bar} aria-label={t("label")}>
      <div className={styles.inner}>
        {views.map((view) => {
          const content = (
            <>
              <strong>{t(view)}</strong>
              <span>{t(`${view}Description`)}</span>
            </>
          );

          return view === "landscape" ? (
            <Link
              key={view}
              href="/orgs"
              className={`${styles.item} ${styles.active}`}
              aria-current="page"
            >
              {content}
            </Link>
          ) : (
            <button
              key={view}
              className={styles.item}
              type="button"
              disabled
              title={t("comingSoon")}
            >
              {content}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
