"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { NEEDS, type NeedKey } from "@/lib/contact/options";
import { MAX_LENGTH, fieldProblem, type RuleField } from "@/lib/contact/rules";
import InquiryDialog, { type ContactTarget, type FieldSpec } from "./InquiryDialog";
import styles from "./ContactBanner.module.css";

export type { ContactTarget };

// The "Contact us" banner and its form. `target` decides where the message goes.
export default function ContactBanner({ target }: { target: ContactTarget }) {
  const t = useTranslations("Contact");
  const dialog = useRef<HTMLDialogElement>(null);

  const text = (name: RuleField, kind: FieldSpec["kind"], label: string, placeholder: string): FieldSpec => ({
    name,
    kind,
    label,
    placeholder,
    maxLength: MAX_LENGTH[name],
    check: (value) => fieldProblem(name, value),
  });

  const rows: FieldSpec[][] = [
    [
      text("name", "text", t("name"), t("namePlaceholder")),
      text("organization", "text", t("organization"), t("organizationPlaceholder")),
    ],
    [
      text("email", "email", t("email"), t("emailPlaceholder")),
      {
        name: "need",
        kind: "select",
        label: t("need"),
        placeholder: t("needPlaceholder"),
        options: (Object.keys(NEEDS) as NeedKey[]).map((key) => ({ value: NEEDS[key], label: t(`needs.${key}`) })),
        check: (value) => {
          const problem = fieldProblem("need", value);
          return problem === "required" ? "needRequired" : problem;
        },
      },
    ],
    [text("message", "textarea", t("message"), t("messagePlaceholder"))],
  ];

  return (
    <>
      <div className={styles.banner}>
        <h3>
          {t("bannerTitle")} <span>{t("bannerAccent")}</span>
        </h3>
        <button type="button" className={styles.bannerBtn} onClick={() => dialog.current?.showModal()}>
          {t("open")}
        </button>
      </div>
      <InquiryDialog
        dialogRef={dialog}
        target={target}
        source="contact"
        rows={rows}
        texts={{ title: t("title"), intro: t("intro"), sentTitle: t("sentTitle"), sentText: t("sentText") }}
      />
    </>
  );
}
