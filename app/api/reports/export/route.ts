import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiPermission } from "@/lib/http";
import { toNumber } from "@/lib/money";

function toCsvValue(value: string | number): string {
  const s = String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv(rows: (string | number)[][]): string {
  // Prepend a UTF-8 BOM so Excel opens Arabic text correctly.
  return "﻿" + rows.map((row) => row.map(toCsvValue).join(",")).join("\r\n");
}

export async function GET(req: NextRequest) {
  try {
    await requireApiPermission("REPORTS_VIEW");
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const type = new URL(req.url).searchParams.get("type") ?? "stock-valuation";

  if (type === "stock-valuation") {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      include: { stockLots: { where: { quantityRemaining: { gt: 0 } } } },
      orderBy: [{ category: "asc" }, { code: "asc" }],
    });

    const rows: (string | number)[][] = [
      ["Code", "Category", "Name (EN)", "Name (AR)", "Stock On Hand", "Avg Unit Cost USD", "Total Value USD"],
    ];
    for (const p of products) {
      const units = p.stockLots.reduce((s, l) => s + l.quantityRemaining, 0);
      const value = p.stockLots.reduce((s, l) => s + l.quantityRemaining * toNumber(l.unitCostUSD), 0);
      if (units === 0) continue;
      rows.push([
        p.code,
        p.category,
        p.nameEn,
        p.nameAr,
        units,
        units ? (value / units).toFixed(2) : "0",
        value.toFixed(2),
      ]);
    }

    return new NextResponse(toCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="stock-valuation-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json({ error: "unknown export type" }, { status: 400 });
}
