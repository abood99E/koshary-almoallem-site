import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { PERMISSIONS } from "@/lib/permissions";
import { revokeAllSessionsForUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const roleValues = Object.values(Role) as [string, ...string[]];
const permissionValues = PERMISSIONS as unknown as [string, ...string[]];

const updateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  role: z.enum(roleValues).optional(),
  isActive: z.boolean().optional(),
  permissionOverrides: z.record(z.enum(permissionValues), z.boolean()).optional(),
});

export const PATCH = withErrorHandling(async (req: NextRequest, ctx) => {
  assertSameOriginRequest(req);
  const admin = await requireApiPermission("USERS_MANAGE");
  const { id } = await ctx.params;

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  const data = parsed.data;

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) throw new ApiError(404, "غير موجود / Not found");

  // Privilege-escalation guardrails: a delegated user-manager (a non-OWNER
  // granted USERS_MANAGE) must not be able to mint new owners or hand out
  // the very permission that let them manage users in the first place.
  if (admin.role !== "OWNER") {
    if (data.role === "OWNER") {
      throw new ApiError(403, "فقط المالك يمكنه منح صلاحية المالك / Only an owner can grant the owner role");
    }
    if (data.permissionOverrides && "USERS_MANAGE" in data.permissionOverrides) {
      throw new ApiError(
        403,
        "فقط المالك يمكنه تعديل صلاحية إدارة المستخدمين / Only an owner can change the USERS_MANAGE permission"
      );
    }
  }

  const demotingOwner = target.role === "OWNER" && data.role && data.role !== "OWNER";
  const deactivatingOwner = target.role === "OWNER" && data.isActive === false;
  if (demotingOwner || deactivatingOwner) {
    const ownerCount = await prisma.user.count({ where: { role: "OWNER", isActive: true } });
    if (ownerCount <= 1) {
      throw new ApiError(
        409,
        "لا يمكن ترك النظام بدون مالك واحد فعّال على الأقل / Cannot leave the system without at least one active owner"
      );
    }
  }

  if (id === admin.id && (data.isActive === false || demotingOwner)) {
    throw new ApiError(400, "لا يمكنك تعطيل أو تخفيض صلاحيتك الخاصة / You cannot deactivate or demote your own account");
  }

  const user = await prisma.user.update({
    where: { id },
    data: {
      name: data.name,
      role: data.role as Role | undefined,
      isActive: data.isActive,
      permissionOverrides: data.permissionOverrides ?? undefined,
    },
  });

  if (data.isActive === false) {
    await revokeAllSessionsForUser(user.id);
  }

  await logAudit({
    userId: admin.id,
    action: "user.update",
    entityType: "User",
    entityId: user.id,
    metadata: data,
  });

  return NextResponse.json({
    item: {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
      isActive: user.isActive,
      permissionOverrides: user.permissionOverrides,
    },
  });
});
