import { notFound } from "next/navigation";
import { requirePagePermission } from "@/lib/page-guard";
import { prisma } from "@/lib/db";
import { InvoiceDetail } from "@/components/invoices/invoice-detail";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePagePermission("INVOICES_VIEW");
  const { id } = await params;

  const [invoice, company] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id },
      include: {
        doctor: true,
        items: { include: { product: true } },
        payments: { orderBy: { date: "desc" } },
        issuedByUser: { select: { name: true } },
      },
    }),
    prisma.companySettings.findUnique({ where: { id: 1 } }),
  ]);
  if (!invoice) notFound();

  return (
    <InvoiceDetail
      invoice={{
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        currency: invoice.currency,
        subtotal: invoice.subtotal.toString(),
        discount: invoice.discount.toString(),
        totalAmount: invoice.totalAmount.toString(),
        amountPaid: invoice.amountPaid.toString(),
        balanceDue: invoice.balanceDue.toString(),
        status: invoice.status,
        issuedAt: invoice.issuedAt.toISOString(),
        notes: invoice.notes,
        voidReason: invoice.voidReason,
        issuedByUser: invoice.issuedByUser,
        doctor: {
          fullName: invoice.doctor.fullName,
          clinicName: invoice.doctor.clinicName,
          phone: invoice.doctor.phone,
          address: invoice.doctor.address,
        },
        items: invoice.items.map((item) => ({
          id: item.id,
          quantity: item.quantity,
          unitPrice: item.unitPrice.toString(),
          lineTotal: item.lineTotal.toString(),
          product: { code: item.product.code, nameAr: item.product.nameAr, nameEn: item.product.nameEn },
        })),
        payments: invoice.payments.map((p) => ({
          id: p.id,
          amount: p.amount.toString(),
          currency: p.currency,
          date: p.date.toISOString(),
          method: p.method,
        })),
      }}
      company={{
        nameAr: company?.nameAr ?? "مكتب أمة لطب الأسنان",
        nameEn: company?.nameEn ?? "Umma Dental Bureau",
        productBrandAr: company?.productBrandAr ?? "",
        productBrandEn: company?.productBrandEn ?? "",
        address: company?.address ?? null,
        phone: company?.phone ?? null,
        invoiceFooterAr: company?.invoiceFooterAr ?? null,
        invoiceFooterEn: company?.invoiceFooterEn ?? null,
      }}
    />
  );
}
