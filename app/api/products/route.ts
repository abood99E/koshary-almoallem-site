import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma, ProductCategory } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";

const categoryValues = Object.values(ProductCategory) as [string, ...string[]];

const createSchema = z.object({
  code: z.string().min(1).max(40),
  category: z.enum(categoryValues),
  nameAr: z.string().min(1).max(200),
  nameEn: z.string().min(1).max(200),
  diameterMm: z.number().nonnegative().nullable().optional(),
  lengthMm: z.number().nonnegative().nullable().optional(),
  screwLengthMm: z.number().nonnegative().nullable().optional(),
  minShaftDiameterMm: z.number().nonnegative().nullable().optional(),
  maxShaftDiameterMm: z.number().nonnegative().nullable().optional(),
  neckHeightMm: z.number().nonnegative().nullable().optional(),
  neckWidthMm: z.number().nonnegative().nullable().optional(),
  abutmentWidthMm: z.number().nonnegative().nullable().optional(),
  defaultPriceUSD: z.number().nonnegative().default(0),
  defaultPriceIQD: z.number().nonnegative().nullable().optional(),
  lowStockThreshold: z.number().int().nonnegative().default(5),
  notes: z.string().max(2000).nullable().optional(),
});

export const GET = withErrorHandling(async (req: NextRequest) => {
  await requireApiPermission("PRODUCTS_VIEW");

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const category = searchParams.get("category");
  const includeInactive = searchParams.get("includeInactive") === "1";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") ?? "50") || 50));

  const where: Prisma.ProductWhereInput = {
    ...(includeInactive ? {} : { isActive: true }),
    ...(category && category !== "ALL" ? { category: category as ProductCategory } : {}),
    ...(q
      ? {
          OR: [
            { code: { contains: q, mode: "insensitive" } },
            { nameAr: { contains: q, mode: "insensitive" } },
            { nameEn: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: [{ category: "asc" }, { diameterMm: "asc" }, { lengthMm: "asc" }, { code: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        stockLots: { select: { quantityRemaining: true } },
      },
    }),
  ]);

  const items = products.map((p) => {
    const { stockLots, ...rest } = p;
    return {
      ...rest,
      stockOnHand: stockLots.reduce((sum, l) => sum + l.quantityRemaining, 0),
    };
  });

  return NextResponse.json({ items, total, page, pageSize });
});

export const POST = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("PRODUCTS_MANAGE");

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  }
  const data = parsed.data;

  const existing = await prisma.product.findUnique({ where: { code: data.code } });
  if (existing) {
    throw new ApiError(409, "رمز المنتج مستخدم مسبقاً / Product code already exists");
  }

  const product = await prisma.product.create({
    data: { ...data, category: data.category as ProductCategory },
  });
  await logAudit({
    userId: user.id,
    action: "product.create",
    entityType: "Product",
    entityId: product.id,
    metadata: { code: product.code },
  });

  return NextResponse.json({ item: product }, { status: 201 });
});
