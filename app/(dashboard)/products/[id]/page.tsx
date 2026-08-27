import { notFound } from "next/navigation";
import { requirePagePermission } from "@/lib/page-guard";
import { prisma } from "@/lib/db";
import { ProductDetail } from "@/components/products/product-detail";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePagePermission("PRODUCTS_VIEW");
  const { id } = await params;

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      stockLots: {
        where: { quantityRemaining: { gt: 0 } },
        orderBy: { receivedDate: "asc" },
      },
    },
  });
  if (!product) notFound();

  const stockOnHand = product.stockLots.reduce((sum, l) => sum + l.quantityRemaining, 0);

  return (
    <ProductDetail
      product={{
        id: product.id,
        code: product.code,
        category: product.category,
        nameAr: product.nameAr,
        nameEn: product.nameEn,
        diameterMm: product.diameterMm?.toString() ?? null,
        lengthMm: product.lengthMm?.toString() ?? null,
        defaultPriceUSD: product.defaultPriceUSD.toString(),
        defaultPriceIQD: product.defaultPriceIQD?.toString() ?? null,
        lowStockThreshold: product.lowStockThreshold,
        isActive: product.isActive,
        notes: product.notes,
        stockOnHand,
        stockLots: product.stockLots.map((lot) => ({
          id: lot.id,
          lotNumber: lot.lotNumber,
          quantityRemaining: lot.quantityRemaining,
          unitCostUSD: lot.unitCostUSD?.toString() ?? null,
          supplier: lot.supplier,
          receivedDate: lot.receivedDate.toISOString(),
          expiryDate: lot.expiryDate?.toISOString() ?? null,
        })),
      }}
    />
  );
}
