import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import LanguageSwitcher from "./LanguageSwitcher";
import styles from "./Header.module.css";

export default function Header() {
  const t = useTranslations("Header");

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        {t("brand")}
      </Link>
      <nav className={styles.nav}>
        <Link href="/orgs">{t("map")}</Link>
      </nav>
      <div className={styles.actions}>
        <LanguageSwitcher />
        <Link href="/login" className="btn">
          {t("signIn")}
        </Link>
      </div>
    </header>
  );
}
