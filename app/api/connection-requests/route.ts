import { submitConnectionRequest } from "@/lib/connection-request-submission";

export async function POST(request: Request) {
  // Install the server-side login verifier and durable duplicate protection before enabling writes.
  return submitConnectionRequest(request, async () => null);
}
