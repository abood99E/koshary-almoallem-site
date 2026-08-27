import { notFound } from "next/navigation";
import { requirePagePermission } from "@/lib/page-guard";
import { prisma } from "@/lib/db";
import { StockCountDetail } from "@/components/stock-count/stock-count-detail";

export default async function StockCountDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePagePermission("STOCK_COUNT_MANAGE");
  const { id } = await params;

  const count = await prisma.stockCount.findUnique({
    where: { id },
    include: {
      items: {
        include: { product: { select: { code: true, nameAr: true, nameEn: true, category: true } } },
        orderBy: [{ product: { category: "asc" } }, { product: { code: "asc" } }],
      },
    },
  });
  if (!count) notFound();

  return (
    <StockCountDetail
      count={{
        id: count.id,
        title: count.title,
        status: count.status,
        month: count.month,
        year: count.year,
        items: count.items.map((i) => ({
          id: i.id,
          systemQuantity: i.systemQuantity,
          countedQuantity: i.countedQuantity,
          variance: i.variance,
          product: i.product,
        })),
      }}
    />
  );
}
