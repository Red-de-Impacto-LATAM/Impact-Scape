import { NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/auth/service";
import { routing } from "@/i18n/routing";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") || "";
  const locale = url.searchParams.get("locale");
  const safeLocale = locale && routing.locales.includes(locale as never) ? locale : routing.defaultLocale;
  let ok = false;
  try {
    ok = token ? (await verifyEmailToken(token)).ok : false;
  } catch (error) {
    console.error("Sign-in link check failed", error);
  }
  return NextResponse.redirect(new URL(ok ? `/${safeLocale}/members` : `/${safeLocale}/login?status=invalid-link`, url));
}
