import { handleContact } from "@/lib/contact/handler";
import { sendContactEmail } from "@/lib/contact/email";

export async function POST(request: Request) {
  return handleContact(request, sendContactEmail);
}
