import { requirePagePermission } from "@/lib/page-guard";
import { ProductsList } from "@/components/products/products-list";

export default async function ProductsPage() {
  await requirePagePermission("PRODUCTS_VIEW");
  return <ProductsList />;
}
