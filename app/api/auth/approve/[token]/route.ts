import { approveAccess } from "@/lib/auth/service";
import { routing } from "@/i18n/routing";

function page(token: string, locale: string) {
  return new Response(`<!doctype html><html><meta charset="utf-8"><title>Member approval</title><body style="font:16px sans-serif;max-width:560px;margin:12vh auto;line-height:1.5"><h1>Member access request</h1><p>Approve this member's Impact Scape sign-in request?</p><form method="post"><input type="hidden" name="locale" value="${locale}"><button name="decision" value="approve">Approve and send sign-in link</button> <button name="decision" value="deny">Deny request</button></form><input type="hidden" value="${token}"></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const localeParam = new URL(request.url).searchParams.get("locale");
  const locale = localeParam && routing.locales.includes(localeParam as never) ? localeParam : routing.defaultLocale;
  // Preserve the capability in the form action without rendering it into the page body.
  return new Response((await page(token, locale).text()).replace('<form method="post">', `<form method="post" action="/api/auth/approve/${encodeURIComponent(token)}">`), { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const data = await request.formData();
  const localeParam = String(data.get("locale") || "");
  const locale = routing.locales.includes(localeParam as never) ? localeParam : routing.defaultLocale;
  const origin = process.env.AUTH_PUBLIC_URL || new URL(request.url).origin;
  const result = await approveAccess(token, data.get("decision") === "approve", origin, locale);
  return new Response(`<h1>${result === "approved" ? "Approved. A sign-in email was queued." : result === "denied" ? "Request denied." : "This approval link is invalid or expired."}</h1>`, { status: result === "invalid" ? 410 : 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
}
