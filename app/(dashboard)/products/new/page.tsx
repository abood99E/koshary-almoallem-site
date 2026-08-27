import { requirePagePermission } from "@/lib/page-guard";
import { getServerI18n } from "@/lib/i18n-server";
import { PageHeader } from "@/components/page-header";
import { ProductForm } from "@/components/products/product-form";

export default async function NewProductPage() {
  await requirePagePermission("PRODUCTS_MANAGE");
  const { t } = await getServerI18n();

  return (
    <div>
      <PageHeader title={t("products.addProduct")} />
      <ProductForm />
    </div>
  );
}
