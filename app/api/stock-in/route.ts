import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  productId: z.string().min(1),
  quantityReceived: z.number().int().positive(),
  lotNumber: z.string().max(60).optional(),
  unitCostUSD: z.number().nonnegative().nullable().optional(),
  supplier: z.string().max(200).nullable().optional(),
  receivedDate: z.string().datetime().optional(),
  expiryDate: z.string().datetime().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

function autoLotNumber() {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `AUTO-${stamp}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

export const POST = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("STOCK_IN");

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  }
  const data = parsed.data;

  const product = await prisma.product.findUnique({ where: { id: data.productId } });
  if (!product || !product.isActive) {
    throw new ApiError(404, "المنتج غير موجود / Product not found");
  }

  const lotNumber = data.lotNumber?.trim() || autoLotNumber();
  const receivedDate = data.receivedDate ? new Date(data.receivedDate) : new Date();

  const existingLot = await prisma.stockLot.findUnique({
    where: { productId_lotNumber: { productId: product.id, lotNumber } },
  });
  if (existingLot) {
    throw new ApiError(409, "رقم الدفعة مستخدم مسبقاً لهذا المنتج / Lot number already used for this product");
  }

  const result = await prisma.$transaction(async (tx) => {
    const lot = await tx.stockLot.create({
      data: {
        productId: product.id,
        lotNumber,
        quantityReceived: data.quantityReceived,
        quantityRemaining: data.quantityReceived,
        unitCostUSD: data.unitCostUSD ?? undefined,
        supplier: data.supplier ?? undefined,
        receivedDate,
        expiryDate: data.expiryDate ? new Date(data.expiryDate) : undefined,
        notes: data.notes ?? undefined,
        receivedByUserId: user.id,
      },
    });

    const movement = await tx.stockMovement.create({
      data: {
        type: "STOCK_IN",
        productId: product.id,
        lotId: lot.id,
        quantity: data.quantityReceived,
        unitPriceUSD: data.unitCostUSD ?? undefined,
        currency: data.unitCostUSD != null ? "USD" : undefined,
        performedByUserId: user.id,
        occurredAt: receivedDate,
        notes: data.notes ?? undefined,
      },
    });

    return { lot, movement };
  });

  await logAudit({
    userId: user.id,
    action: "stock.in",
    entityType: "StockLot",
    entityId: result.lot.id,
    metadata: { productCode: product.code, quantity: data.quantityReceived, lotNumber },
  });

  return NextResponse.json({ item: result }, { status: 201 });
});
