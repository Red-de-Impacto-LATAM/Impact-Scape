import "server-only";
import { AirtableError, createRecords } from "./client";
import { contactConnection, contactTable, dataRequestTable } from "./env";
import { DATA_REQUEST_FIELDS } from "./fields";

export type DataRequestRecord = {
  name: string;
  organization: string;
  email: string;
  phone: string;
  language: string;
  /** Answers for questions with their own column, keyed by question key. */
  answers: Record<string, string>;
  /** "Question: answer" lines for the other questions. */
  additionalAnswers: string;
};

export async function createDataRequestRecord(input: DataRequestRecord): Promise<string> {
  const fields: Record<string, string> = {
    [DATA_REQUEST_FIELDS.name]: input.name,
    [DATA_REQUEST_FIELDS.email]: input.email,
    [DATA_REQUEST_FIELDS.organization]: input.organization,
    [DATA_REQUEST_FIELDS.language]: input.language,
  };
  // A separate data table is told apart by being separate; the shared contact table needs Source.
  const ownTable = dataRequestTable();
  if (!ownTable) fields[DATA_REQUEST_FIELDS.source] = "data-request";
  if (input.phone) fields[DATA_REQUEST_FIELDS.phone] = input.phone;
  if (input.additionalAnswers) fields[DATA_REQUEST_FIELDS.additionalAnswers] = input.additionalAnswers;

  const columns: Record<string, string> = DATA_REQUEST_FIELDS.answers;
  for (const [key, answer] of Object.entries(input.answers)) {
    const column = columns[key];
    if (!column) throw new Error(`No Airtable column for data request question "${key}" (DATA_REQUEST_FIELDS.answers)`);
    if (answer) fields[column] = answer;
  }

  try {
    const [record] = await createRecords(contactConnection(), ownTable ?? contactTable(), [fields]);
    return record.id;
  } catch (error) {
    console.error(
      "Airtable data request write failed:",
      error instanceof AirtableError ? `${error.status} ${error.type}: ${error.message}` : error,
    );
    throw error;
  }
}
