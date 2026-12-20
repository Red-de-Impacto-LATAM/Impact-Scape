import { handleContact } from "@/lib/contact/handler";
import { createContactRecord } from "@/lib/airtable";

export async function POST(request: Request) {
  return handleContact(request, createContactRecord);
}
