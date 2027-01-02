// Questions on the "Request more data" form; the form, validation, Airtable and email read this list.
// To add one: add an entry, add its text under RequestData.questions.<key> in messages/*.json,
// and pick `storage`. "additional" needs nothing else; "column" also needs its column name in
// DATA_REQUEST_FIELDS.answers (lib/airtable/fields.ts).

type BaseQuestion = {
  key: string;
  required: boolean;
  storage: "column" | "additional";
};

export type TextQuestion = BaseQuestion & {
  type: "text" | "textarea";
  maxLength: number;
};

export type SelectQuestion = BaseQuestion & {
  type: "select";
  options: readonly string[];
};

export type DataRequestQuestion = TextQuestion | SelectQuestion;

export const DATA_REQUEST_QUESTIONS = [
  { key: "dataLooking", type: "textarea", required: true, storage: "column", maxLength: 2000 },
  { key: "dataUse", type: "textarea", required: true, storage: "column", maxLength: 2000 },
  { key: "collaboration", type: "textarea", required: false, storage: "additional", maxLength: 1000 },
] as const satisfies readonly DataRequestQuestion[];

export type DataRequestQuestionKey = (typeof DATA_REQUEST_QUESTIONS)[number]["key"];

export type DataRequestAnswers = Record<DataRequestQuestionKey, string>;

export const PHONE_MAX_LENGTH = 40;
