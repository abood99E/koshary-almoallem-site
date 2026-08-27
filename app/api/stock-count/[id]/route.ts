import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";

const schema = z.object({
  items: z
    .array(
      z.object({
        id: z.string(),
        countedQuantity: z.number().int().nonnegative().nullable(),
      })
    )
    .min(1),
});

export const GET = withErrorHandling(async (_req: NextRequest, ctx) => {
  await requireApiPermission("STOCK_COUNT_MANAGE");
  const { id } = await ctx.params;

  const count = await prisma.stockCount.findUnique({
    where: { id },
    include: {
      items: { include: { product: true }, orderBy: [{ product: { category: "asc" } }, { product: { code: "asc" } }] },
    },
  });
  if (!count) throw new ApiError(404, "غير موجود / Not found");

  return NextResponse.json({ item: count });
});

export const PATCH = withErrorHandling(async (req: NextRequest, ctx) => {
  assertSameOriginRequest(req);
  await requireApiPermission("STOCK_COUNT_MANAGE");
  const { id } = await ctx.params;

  const existing = await prisma.stockCount.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "غير موجود / Not found");
  if (existing.status !== "DRAFT") throw new ApiError(409, "الجرد معتمد مسبقاً / Count already finalized");

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, "invalid payload");

  const targetIds = parsed.data.items.map((i) => i.id);
  const currentRows = await prisma.stockCountItem.findMany({
    where: { id: { in: targetIds }, stockCountId: id },
  });
  const systemQtyById = new Map(currentRows.map((r) => [r.id, r.systemQuantity]));

  await prisma.$transaction(
    parsed.data.items
      .filter((item) => systemQtyById.has(item.id))
      .map((item) =>
        prisma.stockCountItem.update({
          where: { id: item.id },
          data: {
            countedQuantity: item.countedQuantity,
            variance:
              item.countedQuantity === null ? null : item.countedQuantity - systemQtyById.get(item.id)!,
          },
        })
      )
  );

  return NextResponse.json({ ok: true });
});
