import { requirePagePermission } from "@/lib/page-guard";
import { StockInForm } from "@/components/stock/stock-in-form";

export default async function StockInPage() {
  await requirePagePermission("STOCK_IN");
  return <StockInForm />;
}
