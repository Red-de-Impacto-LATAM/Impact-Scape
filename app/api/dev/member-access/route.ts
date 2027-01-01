import { NextResponse } from "next/server";
import { devAccessRows, setDevAccessStatus, usingMemoryAccessStore } from "@/lib/auth/access";

// Local only, when AIRTABLE_MEMBER_ACCESS_TABLE is empty: plays the part of RIL's Member access table.
//   GET /api/dev/member-access                                         lists the rows
//   GET /api/dev/member-access?email=member@example.org&status=approved   approves (or pending / revoked)
export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production" || !usingMemoryAccessStore()) return new NextResponse(null, { status: 404 });
  const url = new URL(request.url);
  const email = url.searchParams.get("email")?.trim().toLowerCase();
  const status = url.searchParams.get("status");
  if (email && (status === "pending" || status === "approved" || status === "revoked")) {
    if (!setDevAccessStatus(email, status)) return NextResponse.json({ ok: false, message: "No row for that email. Sign up on /login first." }, { status: 404 });
  }
  return NextResponse.json({ rows: [...devAccessRows().values()] });
}
