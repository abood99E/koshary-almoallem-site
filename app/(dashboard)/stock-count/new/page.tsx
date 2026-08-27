import { requirePagePermission } from "@/lib/page-guard";
import { getServerI18n } from "@/lib/i18n-server";
import { PageHeader } from "@/components/page-header";
import { NewStockCountForm } from "@/components/stock-count/new-stock-count-form";

export default async function NewStockCountPage() {
  await requirePagePermission("STOCK_COUNT_MANAGE");
  const { t } = await getServerI18n();

  return (
    <div>
      <PageHeader title={t("stockCount.newCount")} />
      <NewStockCountForm />
    </div>
  );
}
