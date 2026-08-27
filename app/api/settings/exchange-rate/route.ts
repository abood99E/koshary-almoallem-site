import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling, ApiError, assertSameOriginRequest } from "@/lib/http";
import { logAudit } from "@/lib/audit";

const schema = z.object({ rate: z.number().positive() });

export const GET = withErrorHandling(async () => {
  await requireApiPermission("SETTINGS_MANAGE");
  const history = await prisma.exchangeRate.findMany({
    orderBy: { effectiveAt: "desc" },
    take: 30,
    include: { setByUser: { select: { name: true } } },
  });
  return NextResponse.json({ items: history });
});

export const POST = withErrorHandling(async (req: NextRequest) => {
  assertSameOriginRequest(req);
  const user = await requireApiPermission("SETTINGS_MANAGE");

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, "invalid payload");

  const [rateRow] = await prisma.$transaction([
    prisma.exchangeRate.create({ data: { rate: parsed.data.rate, setByUserId: user.id } }),
    prisma.companySettings.update({ where: { id: 1 }, data: { currentExchangeRate: parsed.data.rate } }),
  ]);

  await logAudit({
    userId: user.id,
    action: "settings.exchange_rate_update",
    entityType: "ExchangeRate",
    entityId: rateRow.id,
    metadata: { rate: parsed.data.rate },
  });

  return NextResponse.json({ item: rateRow }, { status: 201 });
});
