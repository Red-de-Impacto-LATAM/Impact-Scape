import { NextResponse } from "next/server";
import { devOutbox } from "@/lib/auth/email";

// Local only: sign-in emails that were NOT sent because RESEND_API_KEY is empty. Newest first.
export async function GET() {
  if (process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 });
  return NextResponse.json({ provider: "mock", delivery: "not sent; kept in memory until you restart", messages: devOutbox() });
}
