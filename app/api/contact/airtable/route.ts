import { handleContact } from "@/lib/contact/handler";
import { saveToAirtable } from "@/lib/contact/airtable";

export async function POST(request: Request) {
  return handleContact(request, saveToAirtable);
}
