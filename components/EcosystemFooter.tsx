import { useTranslations } from "next-intl";
import styles from "./EcosystemFooter.module.css";

export default function EcosystemFooter() {
  const t = useTranslations("Common");

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <a href="https://redimpacto.org/mapeo">
          {t("backToMapeo")}
        </a>
      </div>
    </footer>
  );
}
