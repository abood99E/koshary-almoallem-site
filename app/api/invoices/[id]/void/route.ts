import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";
import { toNumber } from "@/lib/money";

const schema = z.object({ reason: z.string().min(1).max(500) });

export const POST = withErrorHandling(async (req: NextRequest, ctx) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("INVOICES_MANAGE");
  const { id } = await ctx.params;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, "reason required");

  const invoice = await prisma.invoice.findUnique({ where: { id }, include: { items: true } });
  if (!invoice) throw new ApiError(404, "غير موجود / Not found");
  if (invoice.status === "VOID") throw new ApiError(409, "الفاتورة ملغاة مسبقاً / Already void");
  if (toNumber(invoice.amountPaid) > 0) {
    throw new ApiError(
      409,
      "لا يمكن إلغاء فاتورة عليها دفعات مسجلة، يرجى تسوية الدفعات يدوياً أولاً / Cannot void an invoice with recorded payments"
    );
  }

  await prisma.$transaction(async (tx) => {
    for (const item of invoice.items) {
      const lotNumber = `VOID-${invoice.invoiceNumber}`;
      const lot = await tx.stockLot.create({
        data: {
          productId: item.productId,
          lotNumber: `${lotNumber}-${item.id.slice(-6)}`,
          quantityReceived: item.quantity,
          quantityRemaining: item.quantity,
          receivedDate: new Date(),
          notes: `إرجاع تلقائي من إلغاء الفاتورة ${invoice.invoiceNumber}`,
          receivedByUserId: user.id,
        },
      });

      await tx.stockMovement.create({
        data: {
          type: "RETURN_IN",
          productId: item.productId,
          lotId: lot.id,
          quantity: item.quantity,
          doctorId: invoice.doctorId,
          invoiceId: invoice.id,
          invoiceItemId: item.id,
          performedByUserId: user.id,
          notes: parsed.data.reason,
        },
      });
    }

    const total = toNumber(invoice.totalAmount);
    if (invoice.currency === "USD") {
      await tx.doctor.update({ where: { id: invoice.doctorId }, data: { balanceUSD: { decrement: total } } });
    } else {
      await tx.doctor.update({ where: { id: invoice.doctorId }, data: { balanceIQD: { decrement: total } } });
    }

    await tx.invoice.update({
      where: { id: invoice.id },
      data: { status: "VOID", voidedAt: new Date(), voidReason: parsed.data.reason, balanceDue: 0 },
    });
  });

  await logAudit({
    userId: user.id,
    action: "invoice.void",
    entityType: "Invoice",
    entityId: invoice.id,
    metadata: { invoiceNumber: invoice.invoiceNumber, reason: parsed.data.reason },
  });

  return NextResponse.json({ ok: true });
});
