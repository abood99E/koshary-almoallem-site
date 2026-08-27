import { NextRequest, NextResponse } from "next/server";
import { Prisma, InvoiceStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling } from "@/lib/http";

export const GET = withErrorHandling(async (req: NextRequest) => {
  await requireApiPermission("INVOICES_VIEW");

  const { searchParams } = new URL(req.url);
  const doctorId = searchParams.get("doctorId");
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.trim();

  const where: Prisma.InvoiceWhereInput = {
    ...(doctorId ? { doctorId } : {}),
    ...(status && status !== "ALL" ? { status: status as InvoiceStatus } : {}),
    ...(q
      ? {
          OR: [
            { invoiceNumber: { contains: q, mode: "insensitive" } },
            { doctor: { fullName: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const invoices = await prisma.invoice.findMany({
    where,
    orderBy: { issuedAt: "desc" },
    take: 200,
    include: { doctor: { select: { fullName: true, clinicName: true } } },
  });

  return NextResponse.json({ items: invoices });
});
