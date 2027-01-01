import { NextResponse } from "next/server";
import { normalizeEmail, publicOrigin, requestMemberAccess } from "@/lib/auth/service";
import { routing } from "@/i18n/routing";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { email?: unknown; locale?: unknown };
    const email = normalizeEmail(body.email);
    if (!email) return NextResponse.json({ status: "invalid_email" }, { status: 400 });
    const locale = typeof body.locale === "string" && routing.locales.includes(body.locale as never) ? body.locale : routing.defaultLocale;
    const status = await requestMemberAccess(email, publicOrigin(request), locale);
    return NextResponse.json({ status });
  } catch (error) {
    console.error("Member sign-in request failed", error);
    return NextResponse.json({ status: "unavailable" }, { status: 503 });
  }
}
