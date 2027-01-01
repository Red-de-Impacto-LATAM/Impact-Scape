"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import styles from "./Header.module.css";

export default function HeaderNav() {
  const t = useTranslations("Members");
  const pathname = usePathname();

  const links = [
    { href: "/members", label: t("dashboard") },
    { href: "/orgs", label: t("ecosystem") },
  ];

  return (
    <nav className={styles.nav}>
      {links.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            className={active ? styles.active : undefined}
            aria-current={active ? "page" : undefined}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
