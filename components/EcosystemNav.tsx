import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./EcosystemNav.module.css";

const views = ["landscape", "map", "offerings", "lifecycle", "sdgs"] as const;
type View = (typeof views)[number];

function ViewIcon({ view }: { view: View }) {
  return (
    <svg
      className={styles.icon}
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {view === "landscape" && (
        <>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </>
      )}
      {view === "map" && (
        <>
          <path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Z" />
          <path d="M9 3v16M15 5v16" />
        </>
      )}
      {view === "offerings" && (
        <>
          <path d="m3 7 4-3 5 1 5-1 4 3-2 9-4 4-3-1-3 1-4-4Z" />
          <path d="m7 4 5 1-4 5 3 2 4-4 5 6M8 14l5 5M11 12l6 5" />
        </>
      )}
      {view === "lifecycle" && (
        <>
          <path d="M12 21V10M5 21h14" />
          <path d="M12 14C5 15 3 11 4 7c5-1 8 2 8 7Z" />
          <path d="M12 10c-1-5 3-8 8-7 1 5-3 8-8 7Z" />
        </>
      )}
      {view === "sdgs" && (
        <>
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </>
      )}
    </svg>
  );
}

export default function EcosystemNav() {
  const t = useTranslations("EcosystemNav");

  return (
    <nav className={styles.bar} aria-label={t("label")}>
      <div className={styles.inner}>
        {views.map((view) => {
          const content = (
            <>
              <ViewIcon view={view} />
              <span className={styles.copy}>
                <strong>{t(view)}</strong>
                <span className={styles.description}>
                  {t(`${view}Description`)}
                </span>
              </span>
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
