import { revokeAccess } from "@/lib/auth/service";

function resultPage(message: string) {
  return new Response(`<!doctype html><html><meta charset="utf-8"><title>Impact Scape access</title><body style="font:16px sans-serif;max-width:560px;margin:12vh auto;line-height:1.5"><h1>${message}</h1></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  return new Response(`<!doctype html><html><meta charset="utf-8"><title>Revoke Impact Scape access</title><body style="font:16px sans-serif;max-width:560px;margin:12vh auto;line-height:1.5"><h1>Revoke member access?</h1><p>All active sessions for this sign-in will stop working.</p><form method="post" action="/api/auth/revoke/${encodeURIComponent(token)}"><button>Revoke access</button></form></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function POST(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const revoked = await revokeAccess(token);
  return resultPage(revoked ? "Access revoked. Existing member sessions are now invalid." : "This revoke link is invalid or access was already revoked.");
}
