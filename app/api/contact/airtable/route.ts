import { handleContact } from "@/lib/contact/handler";
import { saveToAirtable } from "@/lib/contact/save";

export async function POST(request: Request) {
  return handleContact(request, saveToAirtable);
}
