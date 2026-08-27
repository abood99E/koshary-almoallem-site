import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";
import { toNumber, usdToIqd, iqdToUsd } from "@/lib/money";

const lineSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative(),
});

const schema = z.object({
  doctorId: z.string().min(1),
  currency: z.enum(["USD", "IQD"]),
  discount: z.number().nonnegative().default(0),
  items: z.array(lineSchema).min(1).max(100),
  notes: z.string().max(2000).nullable().optional(),
  issuedAt: z.string().datetime().optional(),
});

export const POST = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("STOCK_OUT");

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  }
  const data = parsed.data;

  const doctor = await prisma.doctor.findUnique({ where: { id: data.doctorId } });
  if (!doctor || !doctor.isActive) throw new ApiError(404, "الطبيب غير موجود / Doctor not found");

  const productIds = [...new Set(data.items.map((i) => i.productId))];
  const products = await prisma.product.findMany({ where: { id: { in: productIds } } });
  const productMap = new Map(products.map((p) => [p.id, p]));

  for (const item of data.items) {
    const product = productMap.get(item.productId);
    if (!product || !product.isActive) {
      throw new ApiError(404, `منتج غير موجود / Product not found: ${item.productId}`);
    }
  }

  const settings = await prisma.companySettings.findUnique({ where: { id: 1 } });
  const rate = toNumber(settings?.currentExchangeRate ?? 1);

  const issuedAt = data.issuedAt ? new Date(data.issuedAt) : new Date();
  const year = issuedAt.getFullYear();

  const subtotal = data.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const discount = Math.min(data.discount, subtotal);
  const totalAmount = subtotal - discount;

  const result = await prisma.$transaction(async (tx) => {
    // Pre-flight availability check (fast fail with a clear product-level error)
    for (const item of data.items) {
      const available = await tx.stockLot.aggregate({
        where: { productId: item.productId, quantityRemaining: { gt: 0 } },
        _sum: { quantityRemaining: true },
      });
      const total = available._sum.quantityRemaining ?? 0;
      if (total < item.quantity) {
        const product = productMap.get(item.productId)!;
        throw new ApiError(
          409,
          `insufficientStock:${product.code}`
        );
      }
    }

    const counter = await tx.invoiceCounter.upsert({
      where: { year },
      create: { year, lastNumber: 1 },
      update: { lastNumber: { increment: 1 } },
    });
    const invoiceNumber = `INV-${year}-${String(counter.lastNumber).padStart(5, "0")}`;

    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber,
        doctorId: doctor.id,
        currency: data.currency,
        exchangeRateUsed: rate,
        subtotal,
        discount,
        totalAmount,
        amountPaid: 0,
        balanceDue: totalAmount,
        status: "UNPAID",
        issuedByUserId: user.id,
        issuedAt,
        notes: data.notes ?? undefined,
      },
    });

    for (const item of data.items) {
      const product = productMap.get(item.productId)!;
      const lineTotal = item.quantity * item.unitPrice;

      const createdItem = await tx.invoiceItem.create({
        data: {
          invoiceId: invoice.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal,
        },
      });

      const unitPriceUSD = data.currency === "USD" ? item.unitPrice : iqdToUsd(item.unitPrice, rate);
      const unitPriceIQD = data.currency === "IQD" ? item.unitPrice : usdToIqd(item.unitPrice, rate);

      // FIFO deduction across lots, guarded against concurrent overselling.
      let remainingToDeduct = item.quantity;
      const lots = await tx.stockLot.findMany({
        where: { productId: item.productId, quantityRemaining: { gt: 0 } },
        orderBy: { receivedDate: "asc" },
      });

      for (const lot of lots) {
        if (remainingToDeduct <= 0) break;
        const take = Math.min(lot.quantityRemaining, remainingToDeduct);

        const updated = await tx.stockLot.updateMany({
          where: { id: lot.id, quantityRemaining: { gte: take } },
          data: { quantityRemaining: { decrement: take } },
        });
        if (updated.count === 0) {
          throw new ApiError(409, `insufficientStock:${product.code}`);
        }

        await tx.stockMovement.create({
          data: {
            type: "STOCK_OUT",
            productId: item.productId,
            lotId: lot.id,
            quantity: take,
            unitPriceUSD,
            unitPriceIQD,
            currency: data.currency,
            doctorId: doctor.id,
            invoiceId: invoice.id,
            invoiceItemId: createdItem.id,
            performedByUserId: user.id,
            occurredAt: issuedAt,
          },
        });

        remainingToDeduct -= take;
      }

      if (remainingToDeduct > 0) {
        // Should be unreachable given the pre-flight check + conditional
        // decrements above, but never leave stock inconsistent silently.
        throw new ApiError(409, `insufficientStock:${product.code}`);
      }
    }

    if (data.currency === "USD") {
      await tx.doctor.update({
        where: { id: doctor.id },
        data: { balanceUSD: { increment: totalAmount } },
      });
    } else {
      await tx.doctor.update({
        where: { id: doctor.id },
        data: { balanceIQD: { increment: totalAmount } },
      });
    }

    return tx.invoice.findUniqueOrThrow({
      where: { id: invoice.id },
      include: { items: { include: { product: true } }, doctor: true },
    });
  });

  await logAudit({
    userId: user.id,
    action: "invoice.create",
    entityType: "Invoice",
    entityId: result.id,
    metadata: { invoiceNumber: result.invoiceNumber, doctorId: doctor.id, totalAmount, currency: data.currency },
  });

  return NextResponse.json({ item: result }, { status: 201 });
});
