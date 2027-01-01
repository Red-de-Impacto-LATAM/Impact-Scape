import { NextResponse } from "next/server";
import { signOut } from "@/lib/auth/service";
import { routing } from "@/i18n/routing";

export async function POST(request: Request) {
  await signOut();
  const locale = new URL(request.url).searchParams.get("locale");
  const safeLocale = locale && routing.locales.includes(locale as never) ? locale : routing.defaultLocale;
  return NextResponse.redirect(new URL(`/${safeLocale}/login?status=signed-out`, request.url), 303);
}
