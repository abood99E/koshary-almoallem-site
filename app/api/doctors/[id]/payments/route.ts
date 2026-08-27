import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";
import { toNumber } from "@/lib/money";

const schema = z.object({
  amount: z.number().positive(),
  currency: z.enum(["USD", "IQD"]),
  invoiceId: z.string().nullable().optional(),
  method: z.enum(["CASH", "BANK_TRANSFER", "OTHER"]).default("CASH"),
  date: z.string().datetime().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export const POST = withErrorHandling(async (req: NextRequest, ctx) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("PAYMENTS_MANAGE");
  const { id: doctorId } = await ctx.params;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? "invalid payload");
  }
  const data = parsed.data;

  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor) throw new ApiError(404, "الطبيب غير موجود / Doctor not found");

  const settings = await prisma.companySettings.findUnique({ where: { id: 1 } });
  const rate = toNumber(settings?.currentExchangeRate ?? 1);
  const date = data.date ? new Date(data.date) : new Date();

  const result = await prisma.$transaction(async (tx) => {
    let invoice = null as null | { id: string; totalAmount: unknown; amountPaid: unknown; currency: string };
    if (data.invoiceId) {
      invoice = await tx.invoice.findUnique({ where: { id: data.invoiceId } });
      if (!invoice || invoice.currency !== data.currency) {
        throw new ApiError(400, "عملة الدفعة لا تطابق عملة الفاتورة / Payment currency does not match invoice");
      }
    }

    const payment = await tx.payment.create({
      data: {
        doctorId,
        invoiceId: data.invoiceId ?? undefined,
        amount: data.amount,
        currency: data.currency,
        exchangeRateUsed: rate,
        method: data.method,
        date,
        notes: data.notes ?? undefined,
        recordedByUserId: user.id,
      },
    });

    if (invoice) {
      const newPaid = toNumber(invoice.amountPaid) + data.amount;
      const total = toNumber(invoice.totalAmount);
      const balanceDue = Math.max(0, total - newPaid);
      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          amountPaid: newPaid,
          balanceDue,
          status: balanceDue <= 0 ? "PAID" : newPaid > 0 ? "PARTIALLY_PAID" : "UNPAID",
        },
      });
    }

    if (data.currency === "USD") {
      await tx.doctor.update({ where: { id: doctorId }, data: { balanceUSD: { decrement: data.amount } } });
    } else {
      await tx.doctor.update({ where: { id: doctorId }, data: { balanceIQD: { decrement: data.amount } } });
    }

    return payment;
  });

  await logAudit({
    userId: user.id,
    action: "payment.create",
    entityType: "Payment",
    entityId: result.id,
    metadata: { doctorId, amount: data.amount, currency: data.currency },
  });

  return NextResponse.json({ item: result }, { status: 201 });
});
