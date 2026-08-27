import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  fullName: z.string().min(1).max(200).optional(),
  clinicName: z.string().max(200).nullable().optional(),
  phone: z.string().max(50).nullable().optional(),
  secondaryPhone: z.string().max(50).nullable().optional(),
  email: z.string().email().max(200).nullable().optional().or(z.literal("")),
  address: z.string().max(300).nullable().optional(),
  city: z.string().max(120).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const GET = withErrorHandling(async (_req: NextRequest, ctx) => {
  await requireApiPermission("DOCTORS_VIEW");
  const { id } = await ctx.params;

  const doctor = await prisma.doctor.findUnique({
    where: { id },
    include: {
      invoices: {
        orderBy: { issuedAt: "desc" },
        include: { items: false },
      },
      payments: { orderBy: { date: "desc" } },
    },
  });
  if (!doctor) throw new ApiError(404, "غير موجود / Not found");

  return NextResponse.json({ item: doctor });
});

export const PATCH = withErrorHandling(async (req: NextRequest, ctx) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("DOCTORS_MANAGE");
  const { id } = await ctx.params;

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  }

  const existing = await prisma.doctor.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "غير موجود / Not found");

  const data = { ...parsed.data, email: parsed.data.email === "" ? null : parsed.data.email };
  const doctor = await prisma.doctor.update({ where: { id }, data });

  await logAudit({ userId: user.id, action: "doctor.update", entityType: "Doctor", entityId: id });

  return NextResponse.json({ item: doctor });
});
