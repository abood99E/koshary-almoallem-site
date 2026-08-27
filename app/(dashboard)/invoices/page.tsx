import { requirePagePermission } from "@/lib/page-guard";
import { InvoicesList } from "@/components/invoices/invoices-list";

export default async function InvoicesPage() {
  await requirePagePermission("INVOICES_VIEW");
  return <InvoicesList />;
}
