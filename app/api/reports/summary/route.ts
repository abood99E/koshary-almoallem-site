import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiPermission, withErrorHandling } from "@/lib/http";
import { toNumber } from "@/lib/money";

export const GET = withErrorHandling(async () => {
  await requireApiPermission("REPORTS_VIEW");

  const [lots, doctors, movements] = await Promise.all([
    prisma.stockLot.findMany({
      where: { quantityRemaining: { gt: 0 } },
      select: { quantityRemaining: true, unitCostUSD: true, product: { select: { category: true } } },
    }),
    prisma.doctor.findMany({
      where: { OR: [{ balanceUSD: { gt: 0 } }, { balanceIQD: { gt: 0 } }] },
      orderBy: { balanceUSD: "desc" },
      select: { id: true, fullName: true, clinicName: true, balanceUSD: true, balanceIQD: true },
    }),
    prisma.stockMovement.findMany({
      where: { occurredAt: { gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) } },
      select: { type: true, quantity: true, occurredAt: true },
    }),
  ]);

  const byCategory = new Map<string, { units: number; valueUSD: number }>();
  let totalUnits = 0;
  let totalValueUSD = 0;
  for (const lot of lots) {
    const cat = lot.product.category;
    const value = lot.quantityRemaining * toNumber(lot.unitCostUSD);
    const entry = byCategory.get(cat) ?? { units: 0, valueUSD: 0 };
    entry.units += lot.quantityRemaining;
    entry.valueUSD += value;
    byCategory.set(cat, entry);
    totalUnits += lot.quantityRemaining;
    totalValueUSD += value;
  }

  const monthly = new Map<string, { in: number; out: number }>();
  for (const m of movements) {
    const key = `${m.occurredAt.getFullYear()}-${String(m.occurredAt.getMonth() + 1).padStart(2, "0")}`;
    const entry = monthly.get(key) ?? { in: 0, out: 0 };
    if (m.type === "STOCK_IN" || m.type === "ADJUSTMENT_ADD" || m.type === "RETURN_IN") entry.in += m.quantity;
    if (m.type === "STOCK_OUT" || m.type === "ADJUSTMENT_REMOVE") entry.out += m.quantity;
    monthly.set(key, entry);
  }
  const monthlyMovement = Array.from(monthly.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([month, v]) => ({ month, ...v }));

  return NextResponse.json({
    totalUnits,
    totalValueUSD,
    stockValuation: Array.from(byCategory.entries()).map(([category, v]) => ({ category, ...v })),
    monthlyMovement,
    topDebtors: doctors.map((d) => ({
      id: d.id,
      fullName: d.fullName,
      clinicName: d.clinicName,
      balanceUSD: d.balanceUSD.toString(),
      balanceIQD: d.balanceIQD.toString(),
    })),
  });
});
