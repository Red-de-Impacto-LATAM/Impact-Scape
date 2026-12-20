import "server-only";
import { validateContact, type ContactInput } from "./validate";

// Shared by both API routes: parse, validate, run the sender, answer with a short code the
// banner turns into a translated message.
export async function handleContact(
  request: Request,
  send: (input: ContactInput) => Promise<unknown>,
): Promise<Response> {
  // Testing aid, development only (ignored in production builds): open any page with
  // ?simulate=fail and the form shows the "couldn't send" error without sending anything.
  if (process.env.NODE_ENV !== "production" && request.headers.get("x-simulate") === "fail") {
    return Response.json({ ok: false, error: "send_failed" }, { status: 502 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const result = validateContact(body);
  if (!result.ok) {
    // Bots fill the hidden field: answer "ok" so they learn nothing, and send nothing.
    if (result.reason === "spam") return Response.json({ ok: true });
    return Response.json({ ok: false, error: "invalid", fields: result.fields }, { status: 400 });
  }

  try {
    await send(result.data);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: "send_failed" }, { status: 502 });
  }
}
