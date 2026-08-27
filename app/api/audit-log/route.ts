import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling } from "@/lib/http";

export const GET = withErrorHandling(async (req: NextRequest) => {
  await requireApiPermission("AUDIT_LOG_VIEW");

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = 50;

  const [total, items] = await Promise.all([
    prisma.auditLog.count(),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: { name: true, username: true } } },
    }),
  ]);

  return NextResponse.json({ items, total, page, pageSize });
});
