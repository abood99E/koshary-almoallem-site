import { NextRequest, NextResponse } from "next/server";
import { destroyCurrentSession, getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { withErrorHandling, assertSameOriginRequest } from "@/lib/http";

export const POST = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const user = await getCurrentUser();
  await destroyCurrentSession();
  if (user) {
    await logAudit({ userId: user.id, action: "auth.logout", entityType: "User", entityId: user.id });
  }
  return NextResponse.json({ ok: true });
});
