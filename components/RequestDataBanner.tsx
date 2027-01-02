"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { DATA_REQUEST_QUESTIONS, PHONE_MAX_LENGTH, type DataRequestQuestion } from "@/lib/contact/data-request-questions";
import { MAX_LENGTH, fieldProblem, questionProblem } from "@/lib/contact/rules";
import InquiryDialog, { type ContactTarget, type FieldSpec } from "./InquiryDialog";
import styles from "./RequestDataBanner.module.css";

// The "Request more data" button and its form. The questions come from DATA_REQUEST_QUESTIONS.
export default function RequestDataBanner({ target }: { target: ContactTarget }) {
  const t = useTranslations("RequestData");
  const tc = useTranslations("Contact");
  const dialog = useRef<HTMLDialogElement>(null);

  const questions: FieldSpec[] = (DATA_REQUEST_QUESTIONS as readonly DataRequestQuestion[]).map((question) => ({
    name: question.key,
    kind: question.type,
    label: question.required ? t(`questions.${question.key}.label`) : `${t(`questions.${question.key}.label`)} ${t("optional")}`,
    placeholder: t(`questions.${question.key}.placeholder`),
    maxLength: question.type === "select" ? undefined : question.maxLength,
    options: question.type === "select"
      ? question.options.map((value) => ({ value, label: t(`questions.${question.key}.options.${value}`) }))
      : undefined,
    check: (value) => questionProblem(question, value),
  }));

  const rows: FieldSpec[][] = [
    [
      { name: "name", kind: "text", label: tc("name"), placeholder: tc("namePlaceholder"), maxLength: MAX_LENGTH.name, check: (v) => fieldProblem("name", v) },
      { name: "organization", kind: "text", label: tc("organization"), placeholder: tc("organizationPlaceholder"), maxLength: MAX_LENGTH.organization, check: (v) => fieldProblem("organization", v) },
    ],
    [
      { name: "email", kind: "email", label: tc("email"), placeholder: tc("emailPlaceholder"), maxLength: MAX_LENGTH.email, check: (v) => fieldProblem("email", v) },
      { name: "phone", kind: "tel", label: `${t("phone")} ${t("optional")}`, placeholder: t("phonePlaceholder"), maxLength: PHONE_MAX_LENGTH, check: (v) => fieldProblem("phone", v) },
    ],
    ...questions.map((question) => [question]),
  ];

  return (
    <>
      <button type="button" className={styles.openBtn} onClick={() => dialog.current?.showModal()}>
        {t("open")}
      </button>
      <InquiryDialog
        dialogRef={dialog}
        target={target}
        source="data-request"
        rows={rows}
        texts={{ title: t("title"), intro: t("intro"), sentTitle: t("sentTitle"), sentText: t("sentText") }}
      />
    </>
  );
}
