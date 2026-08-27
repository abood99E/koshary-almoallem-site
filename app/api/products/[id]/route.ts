import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ProductCategory } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";

const categoryValues = Object.values(ProductCategory) as [string, ...string[]];

const updateSchema = z.object({
  category: z.enum(categoryValues).optional(),
  nameAr: z.string().min(1).max(200).optional(),
  nameEn: z.string().min(1).max(200).optional(),
  diameterMm: z.number().nonnegative().nullable().optional(),
  lengthMm: z.number().nonnegative().nullable().optional(),
  screwLengthMm: z.number().nonnegative().nullable().optional(),
  minShaftDiameterMm: z.number().nonnegative().nullable().optional(),
  maxShaftDiameterMm: z.number().nonnegative().nullable().optional(),
  neckHeightMm: z.number().nonnegative().nullable().optional(),
  neckWidthMm: z.number().nonnegative().nullable().optional(),
  abutmentWidthMm: z.number().nonnegative().nullable().optional(),
  defaultPriceUSD: z.number().nonnegative().optional(),
  defaultPriceIQD: z.number().nonnegative().nullable().optional(),
  lowStockThreshold: z.number().int().nonnegative().optional(),
  notes: z.string().max(2000).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const GET = withErrorHandling(async (_req: NextRequest, ctx) => {
  await requireApiPermission("PRODUCTS_VIEW");
  const { id } = await ctx.params;

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      stockLots: {
        where: { quantityRemaining: { gt: 0 } },
        orderBy: { receivedDate: "asc" },
      },
    },
  });
  if (!product) throw new ApiError(404, "غير موجود / Not found");

  const stockOnHand = product.stockLots.reduce((sum, l) => sum + l.quantityRemaining, 0);

  return NextResponse.json({ item: { ...product, stockOnHand } });
});

export const PATCH = withErrorHandling(async (req: NextRequest, ctx) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("PRODUCTS_MANAGE");
  const { id } = await ctx.params;

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  }

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "غير موجود / Not found");

  const product = await prisma.product.update({
    where: { id },
    data: { ...parsed.data, category: parsed.data.category as ProductCategory | undefined },
  });

  await logAudit({
    userId: user.id,
    action: "product.update",
    entityType: "Product",
    entityId: product.id,
    metadata: { changes: parsed.data },
  });

  return NextResponse.json({ item: product });
});
