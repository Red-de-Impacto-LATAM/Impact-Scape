import { NextResponse } from "next/server";
import { normalizeEmail } from "@/lib/auth/service";
import { memberRepository } from "@/lib/auth/members";
import { config } from "@/lib/config";
import { findMemberOrgByEmail } from "@/lib/airtable";

export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 });
  const email = normalizeEmail(new URL(request.url).searchParams.get("email"));
  if (!email) return NextResponse.json({ ok: false, message: "Provide a valid email query parameter." }, { status: 400 });

  try {
    if (config.auth.provider === "airtable") {
      const record = await findMemberOrgByEmail(email);
      return NextResponse.json({ ok: true, provider: config.auth.provider, found: Boolean(record), isMember: Boolean(record) });
    }
    const member = await memberRepository().findByEmail(email);
    return NextResponse.json({ ok: true, provider: config.auth.provider, found: Boolean(member), isMember: member?.isMember === true });
  } catch {
    return NextResponse.json({ ok: false, provider: config.auth.provider, message: "The member lookup failed. Check the server configuration and Airtable field names." }, { status: 503 });
  }
}
