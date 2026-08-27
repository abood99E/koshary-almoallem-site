import { requirePagePermission } from "@/lib/page-guard";
import { prisma } from "@/lib/db";
import { StockOutForm } from "@/components/stock/stock-out-form";
import { toNumber } from "@/lib/money";

export default async function StockOutPage() {
  await requirePagePermission("STOCK_OUT");
  const settings = await prisma.companySettings.findUnique({ where: { id: 1 } });
  return <StockOutForm currentRate={toNumber(settings?.currentExchangeRate ?? 1310)} />;
}
