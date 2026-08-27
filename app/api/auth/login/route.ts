import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  createSession,
  isLockedOut,
  recordLoginAttempt,
  verifyPassword,
  LOCKOUT_WINDOW_MINUTES,
} from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";

const schema = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(200),
});

export const POST = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, "بيانات الدخول غير صحيحة / Invalid login payload");
  }
  const { username, password } = parsed.data;
  const normalizedUsername = username.trim().toLowerCase();

  if (await isLockedOut(normalizedUsername)) {
    throw new ApiError(
      429,
      `تم قفل الحساب مؤقتاً، حاول بعد ${LOCKOUT_WINDOW_MINUTES} دقيقة / Account temporarily locked, try again in ${LOCKOUT_WINDOW_MINUTES} minutes`
    );
  }

  const user = await prisma.user.findUnique({ where: { username: normalizedUsername } });

  if (!user || !user.isActive) {
    await recordLoginAttempt(normalizedUsername, false, user?.id);
    throw new ApiError(401, "اسم المستخدم أو كلمة المرور غير صحيحة / Invalid username or password");
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    await recordLoginAttempt(normalizedUsername, false, user.id);
    throw new ApiError(401, "اسم المستخدم أو كلمة المرور غير صحيحة / Invalid username or password");
  }

  await recordLoginAttempt(normalizedUsername, true, user.id);
  await createSession(user.id);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await logAudit({ userId: user.id, action: "auth.login", entityType: "User", entityId: user.id });

  return NextResponse.json({
    ok: true,
    mustChangePassword: user.mustChangePassword,
  });
});
