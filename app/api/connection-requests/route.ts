import { submitConnectionRequest } from "@/lib/connection-request-submission";
import { currentMember } from "@/lib/auth/service";

export async function POST(request: Request) {
  // Still off until CONNECTION_REQUESTS_ENABLED=true (durable duplicate protection is a separate task).
  return submitConnectionRequest(request, async () => {
    const member = await currentMember();
    return member ? { verifiedEmail: member.email, organizationId: member.orgId } : null;
  });
}
