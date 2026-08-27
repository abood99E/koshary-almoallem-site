import { notFound } from "next/navigation";
import { requirePagePermission } from "@/lib/page-guard";
import { prisma } from "@/lib/db";
import { DoctorDetail } from "@/components/doctors/doctor-detail";

export default async function DoctorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePagePermission("DOCTORS_VIEW");
  const { id } = await params;

  const doctor = await prisma.doctor.findUnique({
    where: { id },
    include: {
      invoices: { orderBy: { issuedAt: "desc" } },
      payments: { orderBy: { date: "desc" } },
    },
  });
  if (!doctor) notFound();

  return (
    <DoctorDetail
      doctor={{
        id: doctor.id,
        fullName: doctor.fullName,
        clinicName: doctor.clinicName,
        phone: doctor.phone,
        secondaryPhone: doctor.secondaryPhone,
        email: doctor.email,
        address: doctor.address,
        city: doctor.city,
        notes: doctor.notes,
        balanceUSD: doctor.balanceUSD.toString(),
        balanceIQD: doctor.balanceIQD.toString(),
        invoices: doctor.invoices.map((i) => ({
          id: i.id,
          invoiceNumber: i.invoiceNumber,
          currency: i.currency,
          totalAmount: i.totalAmount.toString(),
          amountPaid: i.amountPaid.toString(),
          balanceDue: i.balanceDue.toString(),
          status: i.status,
          issuedAt: i.issuedAt.toISOString(),
        })),
        payments: doctor.payments.map((p) => ({
          id: p.id,
          amount: p.amount.toString(),
          currency: p.currency,
          method: p.method,
          date: p.date.toISOString(),
          invoiceId: p.invoiceId,
          notes: p.notes,
        })),
      }}
    />
  );
}
