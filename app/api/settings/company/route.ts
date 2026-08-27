import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  nameAr: z.string().min(1).max(200).optional(),
  nameEn: z.string().min(1).max(200).optional(),
  productBrandAr: z.string().max(200).optional(),
  productBrandEn: z.string().max(200).optional(),
  address: z.string().max(300).nullable().optional(),
  phone: z.string().max(50).nullable().optional(),
  email: z.string().email().max(200).nullable().optional().or(z.literal("")),
  invoiceFooterAr: z.string().max(1000).nullable().optional(),
  invoiceFooterEn: z.string().max(1000).nullable().optional(),
  lowStockThreshold: z.number().int().nonnegative().optional(),
});

export const GET = withErrorHandling(async () => {
  await requireApiPermission("SETTINGS_MANAGE");
  const settings = await prisma.companySettings.findUnique({ where: { id: 1 } });
  return NextResponse.json({ item: settings });
});

export const PATCH = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("SETTINGS_MANAGE");

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  const data = { ...parsed.data, email: parsed.data.email === "" ? null : parsed.data.email };

  const settings = await prisma.companySettings.update({ where: { id: 1 }, data });

  await logAudit({ userId: user.id, action: "settings.company_update", entityType: "CompanySettings", entityId: "1" });

  return NextResponse.json({ item: settings });
});
