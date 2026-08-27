import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  createSession,
  hashPassword,
  isPasswordStrongEnough,
  requireUser,
  revokeAllSessionsForUser,
  verifyPassword,
} from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";

const schema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "passwordsDontMatch",
    path: ["confirmPassword"],
  });

export const POST = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const authUser = await requireUser();

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "invalid";
    throw new ApiError(400, message);
  }
  const { currentPassword, newPassword } = parsed.data;

  if (!isPasswordStrongEnough(newPassword)) {
    throw new ApiError(400, "weakPassword");
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: authUser.id } });
  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, "invalidCredentials");
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, mustChangePassword: false },
  });

  // Invalidate every other session (and this one), then issue a fresh cookie
  // so the user stays logged in only on this device.
  await revokeAllSessionsForUser(user.id);
  await createSession(user.id);

  await logAudit({ userId: user.id, action: "auth.password_change", entityType: "User", entityId: user.id });

  return NextResponse.json({ ok: true });
});
