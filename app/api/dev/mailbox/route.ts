import { NextResponse } from "next/server";
import { readAuthState } from "@/lib/auth/store";

export async function GET() {
  if (process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 });
  const state = await readAuthState();
  return NextResponse.json({ provider: "mock", delivery: "not sent; messages are saved locally", messages: state.outbox });
}
