import Image from "next/image";
import HeaderNav from "./HeaderNav";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import LanguageSwitcher from "./LanguageSwitcher";
import styles from "./Header.module.css";

export default function Header() {
  const t = useTranslations("Header");

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        <Image
          src="/ril-logo.svg"
          alt={t("brand")}
          width={68}
          height={55}
          className={styles.logo}
        />
        <span className={styles.product}>Impact Scape</span>
      </Link>

      <HeaderNav />

      <div className={styles.actions}>
        <LanguageSwitcher />
        <Link href="/login" className={styles.signIn}>
          {t("signIn")}
        </Link>
      </div>
    </header>
  );
}
