import { requirePagePermission } from "@/lib/page-guard";
import { StockCountList } from "@/components/stock-count/stock-count-list";

export default async function StockCountPage() {
  await requirePagePermission("STOCK_COUNT_MANAGE");
  return <StockCountList />;
}
