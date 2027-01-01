import { NextResponse } from "next/server";
import { normalizeEmail, requestMemberAccess } from "@/lib/auth/service";
import { routing } from "@/i18n/routing";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { email?: unknown; locale?: unknown };
    const email = normalizeEmail(body.email);
    if (!email) return NextResponse.json({ status: "invalid_email" }, { status: 400 });
    const locale = typeof body.locale === "string" && routing.locales.includes(body.locale as never) ? body.locale : routing.defaultLocale;
    const origin = process.env.AUTH_PUBLIC_URL || new URL(request.url).origin;
    const result = await requestMemberAccess(email, origin, locale);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Member sign-in request failed", error);
    return NextResponse.json({ status: "unavailable" }, { status: 503 });
  }
}
