import { requirePagePermission } from "@/lib/page-guard";
import { ReportsView } from "@/components/reports/reports-view";

export default async function ReportsPage() {
  await requirePagePermission("REPORTS_VIEW");
  return <ReportsView />;
}
