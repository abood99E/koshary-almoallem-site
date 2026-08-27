import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  title: z.string().min(1).max(200),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  notes: z.string().max(2000).nullable().optional(),
});

export const GET = withErrorHandling(async () => {
  await requireApiPermission("STOCK_COUNT_MANAGE");
  const counts = await prisma.stockCount.findMany({
    orderBy: { startedAt: "desc" },
    include: { _count: { select: { items: true } } },
  });
  return NextResponse.json({ items: counts });
});

export const POST = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("STOCK_COUNT_MANAGE");

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  const data = parsed.data;

  const openExisting = await prisma.stockCount.findFirst({ where: { status: "DRAFT" } });
  if (openExisting) {
    throw new ApiError(409, "يوجد جرد آخر لم يُعتمد بعد، أكمله أو ألغِه أولاً / An unfinished count already exists");
  }

  // Only products that currently carry stock are pre-populated — a monthly
  // count is a physical recount of what is actually sitting in the
  // warehouse, not a request to type "0" against every catalogue SKU that
  // was never stocked.
  const products = await prisma.product.findMany({
    where: { isActive: true, stockLots: { some: { quantityRemaining: { gt: 0 } } } },
    include: { stockLots: { select: { quantityRemaining: true } } },
  });

  const stockCount = await prisma.stockCount.create({
    data: {
      title: data.title,
      month: data.month,
      year: data.year,
      notes: data.notes ?? undefined,
      startedByUserId: user.id,
      items: {
        create: products.map((p) => ({
          productId: p.id,
          systemQuantity: p.stockLots.reduce((sum, l) => sum + l.quantityRemaining, 0),
        })),
      },
    },
  });

  await logAudit({
    userId: user.id,
    action: "stockcount.start",
    entityType: "StockCount",
    entityId: stockCount.id,
    metadata: { title: data.title, productCount: products.length },
  });

  return NextResponse.json({ item: stockCount }, { status: 201 });
});
