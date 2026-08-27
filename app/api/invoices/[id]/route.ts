import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError } from "@/lib/http";

export const GET = withErrorHandling(async (_req: NextRequest, ctx) => {
  await requireApiPermission("INVOICES_VIEW");
  const { id } = await ctx.params;

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      doctor: true,
      items: { include: { product: true } },
      payments: { orderBy: { date: "desc" } },
      issuedByUser: { select: { name: true } },
    },
  });
  if (!invoice) throw new ApiError(404, "غير موجود / Not found");

  return NextResponse.json({ item: invoice });
});
