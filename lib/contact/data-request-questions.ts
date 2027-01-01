// The questions on the "Request more data" form. This list is the one place to edit to add,
// remove or reorder a question: the form, the validation and the email all read from it.
// No Airtable code here, so the form (a client component) can import it.
//
// To add a question:
//   1. Add an entry below (the `key` must be unique and use letters/digits only).
//   2. Add its text in messages/{es,en,pt}.json under RequestData.questions.<key>
//      ("label" and "placeholder"; plus "options.<value>" for a select).
//   3. Add its column name in lib/airtable/fields.ts (DATA_REQUEST_FIELDS).
//   4. Create that column in the Airtable table.

type BaseQuestion = {
  /** Id used in the request body, the messages file and DATA_REQUEST_FIELDS. */
  key: string;
  required: boolean;
};

export type TextQuestion = BaseQuestion & {
  type: "text" | "textarea";
  maxLength: number;
};

export type SelectQuestion = BaseQuestion & {
  type: "select";
  /** Values stored and sent; the visible labels come from messages (options.<value>). */
  options: readonly string[];
};

export type DataRequestQuestion = TextQuestion | SelectQuestion;

export const DATA_REQUEST_QUESTIONS = [
  { key: "dataLooking", type: "textarea", required: true, maxLength: 2000 },
  { key: "dataUse", type: "textarea", required: true, maxLength: 2000 },
] as const satisfies readonly DataRequestQuestion[];

export type DataRequestQuestionKey = (typeof DATA_REQUEST_QUESTIONS)[number]["key"];

/** The visitor's answers, keyed by question. */
export type DataRequestAnswers = Record<DataRequestQuestionKey, string>;

/** Limit for the optional phone number field (not a question: it is always on the form). */
export const PHONE_MAX_LENGTH = 40;
