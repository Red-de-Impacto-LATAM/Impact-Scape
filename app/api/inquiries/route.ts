import { handleContact } from "@/lib/contact/handler";
import { sendToBoth } from "@/lib/contact/both";

// Airtable + email together (RIL's chosen setup).
export async function POST(request: Request) {
  return handleContact(request, sendToBoth);
}
