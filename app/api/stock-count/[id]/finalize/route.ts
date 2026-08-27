import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";

export const POST = withErrorHandling(async (req: NextRequest, ctx) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("STOCK_COUNT_MANAGE");
  const { id } = await ctx.params;

  const count = await prisma.stockCount.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!count) throw new ApiError(404, "غير موجود / Not found");
  if (count.status !== "DRAFT") throw new ApiError(409, "الجرد معتمد مسبقاً / Already finalized");

  const uncounted = count.items.filter((i) => i.countedQuantity === null);
  if (uncounted.length > 0) {
    throw new ApiError(
      400,
      `يوجد ${uncounted.length} منتج لم يُدخل له عدد فعلي / ${uncounted.length} products still need a counted quantity`
    );
  }

  await prisma.$transaction(async (tx) => {
    for (const item of count.items) {
      const variance = (item.countedQuantity ?? item.systemQuantity) - item.systemQuantity;
      if (variance === 0) continue;

      if (variance > 0) {
        const lot = await tx.stockLot.create({
          data: {
            productId: item.productId,
            lotNumber: `ADJ-${count.id.slice(-6)}-${randomBytes(2).toString("hex").toUpperCase()}`,
            quantityReceived: variance,
            quantityRemaining: variance,
            receivedDate: new Date(),
            notes: `تسوية جرد: ${count.title}`,
            receivedByUserId: user.id,
          },
        });
        await tx.stockMovement.create({
          data: {
            type: "ADJUSTMENT_ADD",
            productId: item.productId,
            lotId: lot.id,
            quantity: variance,
            performedByUserId: user.id,
            stockCountId: count.id,
            notes: `تسوية جرد: ${count.title}`,
          },
        });
      } else {
        let remaining = Math.abs(variance);
        const lots = await tx.stockLot.findMany({
          where: { productId: item.productId, quantityRemaining: { gt: 0 } },
          orderBy: { receivedDate: "asc" },
        });
        for (const lot of lots) {
          if (remaining <= 0) break;
          const take = Math.min(lot.quantityRemaining, remaining);
          const updated = await tx.stockLot.updateMany({
            where: { id: lot.id, quantityRemaining: { gte: take } },
            data: { quantityRemaining: { decrement: take } },
          });
          if (updated.count === 0) continue;
          await tx.stockMovement.create({
            data: {
              type: "ADJUSTMENT_REMOVE",
              productId: item.productId,
              lotId: lot.id,
              quantity: take,
              performedByUserId: user.id,
              stockCountId: count.id,
              notes: `تسوية جرد: ${count.title}`,
            },
          });
          remaining -= take;
        }
        // If remaining > 0 here, the recorded stock was already less than the
        // system expected (e.g. concurrent sale) — nothing further to deduct.
      }
    }

    await tx.stockCount.update({
      where: { id: count.id },
      data: { status: "FINALIZED", finalizedByUserId: user.id, finalizedAt: new Date() },
    });
  });

  await logAudit({
    userId: user.id,
    action: "stockcount.finalize",
    entityType: "StockCount",
    entityId: count.id,
    metadata: { title: count.title },
  });

  return NextResponse.json({ ok: true });
});
