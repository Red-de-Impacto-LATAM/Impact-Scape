import { revokeAccess } from "@/lib/auth/service";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const localeParam = new URL(request.url).searchParams.get("locale");
  const locale = localeParam && routing.locales.includes(localeParam as never) ? localeParam : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "AuthActions" });
  return new Response(`<!doctype html><html lang="${locale}"><meta charset="utf-8"><title>${t("revokeTitle")}</title><body style="font:16px sans-serif;max-width:560px;margin:12vh auto;line-height:1.5"><h1>${t("revokeTitle")}</h1><p>${t("revokePrompt")}</p><form method="post" action="/api/auth/revoke/${encodeURIComponent(token)}"><input type="hidden" name="locale" value="${locale}"><button>${t("revokeButton")}</button></form></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const revoked = await revokeAccess(token);
  const formData = await request.formData();
  const localeParam = String(formData.get("locale") || "");
  const locale = routing.locales.includes(localeParam as never) ? localeParam : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "AuthActions" });
  const message = revoked ? t("revokeDone") : t("revokeInvalid");
  return new Response(`<!doctype html><html lang="${locale}"><meta charset="utf-8"><title>${t("revokeTitle")}</title><body style="font:16px sans-serif;max-width:560px;margin:12vh auto;line-height:1.5"><h1>${message}</h1></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
