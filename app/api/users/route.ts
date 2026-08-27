import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { hashPassword, isPasswordStrongEnough } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { randomBytes } from "node:crypto";

const roleValues = Object.values(Role) as [string, ...string[]];

const createSchema = z.object({
  name: z.string().min(1).max(200),
  username: z
    .string()
    .min(3)
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/, "usernameFormat"),
  role: z.enum(roleValues),
});

function generateTempPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

export const GET = withErrorHandling(async () => {
  await requireApiPermission("USERS_MANAGE");
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      username: true,
      role: true,
      isActive: true,
      permissionOverrides: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ items: users });
});

export const POST = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const admin = await requireApiPermission("USERS_MANAGE");

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  }
  const data = parsed.data;

  if (data.role === "OWNER" && admin.role !== "OWNER") {
    throw new ApiError(403, "فقط المالك يمكنه منح صلاحية المالك / Only an owner can grant the owner role");
  }

  const existing = await prisma.user.findUnique({ where: { username: data.username.toLowerCase() } });
  if (existing) throw new ApiError(409, "اسم المستخدم مستخدم مسبقاً / Username already taken");

  const tempPassword = generateTempPassword();
  if (!isPasswordStrongEnough(tempPassword)) throw new ApiError(500, "password generation failed");
  const passwordHash = await hashPassword(tempPassword);

  const user = await prisma.user.create({
    data: {
      name: data.name,
      username: data.username.toLowerCase(),
      role: data.role as Role,
      passwordHash,
      mustChangePassword: true,
    },
  });

  await logAudit({
    userId: admin.id,
    action: "user.create",
    entityType: "User",
    entityId: user.id,
    metadata: { username: user.username, role: user.role },
  });

  return NextResponse.json({ item: { id: user.id, tempPassword } }, { status: 201 });
});
