import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  fullName: z.string().min(1).max(200),
  clinicName: z.string().max(200).nullable().optional(),
  phone: z.string().max(50).nullable().optional(),
  secondaryPhone: z.string().max(50).nullable().optional(),
  email: z.string().email().max(200).nullable().optional().or(z.literal("")),
  address: z.string().max(300).nullable().optional(),
  city: z.string().max(120).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export const GET = withErrorHandling(async (req: NextRequest) => {
  await requireApiPermission("DOCTORS_VIEW");

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const includeInactive = searchParams.get("includeInactive") === "1";

  const where: Prisma.DoctorWhereInput = {
    ...(includeInactive ? {} : { isActive: true }),
    ...(q
      ? {
          OR: [
            { fullName: { contains: q, mode: "insensitive" } },
            { clinicName: { contains: q, mode: "insensitive" } },
            { phone: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const doctors = await prisma.doctor.findMany({
    where,
    orderBy: { fullName: "asc" },
    take: 300,
  });

  return NextResponse.json({ items: doctors });
});

export const POST = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("DOCTORS_MANAGE");

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  }
  const data = parsed.data;

  const doctor = await prisma.doctor.create({
    data: { ...data, email: data.email || null, createdByUserId: user.id },
  });

  await logAudit({
    userId: user.id,
    action: "doctor.create",
    entityType: "Doctor",
    entityId: doctor.id,
    metadata: { fullName: doctor.fullName },
  });

  return NextResponse.json({ item: doctor }, { status: 201 });
});
