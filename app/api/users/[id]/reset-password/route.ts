import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { hashPassword, revokeAllSessionsForUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

function generateTempPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

export const POST = withErrorHandling(async (req: NextRequest, ctx) => {
  assertSameOriginRequest(req);
  const admin = await requireApiPermission("USERS_MANAGE");
  const { id } = await ctx.params;

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) throw new ApiError(404, "غير موجود / Not found");

  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);

  await prisma.user.update({
    where: { id },
    data: { passwordHash, mustChangePassword: true },
  });
  await revokeAllSessionsForUser(id);

  await logAudit({ userId: admin.id, action: "user.reset_password", entityType: "User", entityId: id });

  return NextResponse.json({ tempPassword });
});
