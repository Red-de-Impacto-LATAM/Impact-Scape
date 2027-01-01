import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import LanguageSwitcher from "./LanguageSwitcher";
import styles from "./Header.module.css";

export default function Header() {
  const t = useTranslations("Header");
  const members = useTranslations("Members");

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        <span className={styles.organization}>{t("brand")}</span>
        <span className={styles.product}>Impact Scape</span>
      </Link>

      <nav className={styles.nav}>
        <Link href="/members">{members("dashboard")}</Link>
        <Link href="/orgs">{members("ecosystem")}</Link>
      </nav>

      <div className={styles.actions}>
        <LanguageSwitcher />
        <Link href="/login" className={styles.signIn}>
          {t("signIn")}
        </Link>
      </div>
    </header>
  );
}
