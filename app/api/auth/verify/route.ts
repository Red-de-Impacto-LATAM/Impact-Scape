import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { verifyEmailToken } from "@/lib/auth/service";
import { routing } from "@/i18n/routing";

const safeLocale = (locale: unknown) =>
  typeof locale === "string" && routing.locales.includes(locale as never) ? locale : routing.defaultLocale;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Opening the emailed link only shows a "Sign in" button; the POST below does the sign-in.
// Email security scanners (Outlook, Gmail, company filters) open links before the person does.
// If opening the link signed in, the scanner would use up the one-time link and the real click would fail.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const locale = safeLocale(url.searchParams.get("locale"));
  const token = url.searchParams.get("token") || "";
  const t = await getTranslations({ locale, namespace: "AuthEmail" });
  const html = `<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(t("confirmTitle"))}</title>
<body style="font:16px/1.5 sans-serif;max-width:480px;margin:15vh auto;padding:0 20px;text-align:center">
<h1 style="font-size:24px">${esc(t("confirmTitle"))}</h1><p>${esc(t("confirmText"))}</p>
<form method="post" action="/api/auth/verify"><input type="hidden" name="token" value="${esc(token)}"><input type="hidden" name="locale" value="${locale}">
<button style="padding:12px 24px;font:16px sans-serif;background:#1f4e79;color:#fff;border:0;border-radius:6px;cursor:pointer">${esc(t("signInButton"))}</button></form></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

export async function POST(request: Request) {
  const data = await request.formData().catch(() => null);
  const locale = safeLocale(data?.get("locale"));
  const token = String(data?.get("token") || "");
  let ok = false;
  try {
    ok = token ? (await verifyEmailToken(token)).ok : false;
  } catch (error) {
    console.error("Sign-in link check failed", error);
  }
  // 303 turns the POST into a normal page load.
  return NextResponse.redirect(new URL(ok ? `/${locale}/members` : `/${locale}/login?status=invalid-link`, request.url), 303);
}
