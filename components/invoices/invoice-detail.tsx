"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Printer, Ban, ArrowRight, Loader2 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { useSession } from "@/components/session-provider";
import { Badge, Button, Card, Textarea } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { UmmaLogo, MonoImplantLogo } from "@/components/logos";

export interface InvoiceDetailData {
  id: string;
  invoiceNumber: string;
  currency: "USD" | "IQD";
  subtotal: string;
  discount: string;
  totalAmount: string;
  amountPaid: string;
  balanceDue: string;
  status: string;
  issuedAt: string;
  notes: string | null;
  voidReason: string | null;
  issuedByUser: { name: string } | null;
  doctor: { fullName: string; clinicName: string | null; phone: string | null; address: string | null };
  items: Array<{
    id: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
    product: { code: string; nameAr: string; nameEn: string };
  }>;
  payments: Array<{ id: string; amount: string; currency: string; date: string; method: string }>;
}

export interface CompanyInfo {
  nameAr: string;
  nameEn: string;
  productBrandAr: string;
  productBrandEn: string;
  address: string | null;
  phone: string | null;
  invoiceFooterAr: string | null;
  invoiceFooterEn: string | null;
}

const statusTone: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  PAID: "success",
  PARTIALLY_PAID: "warning",
  UNPAID: "danger",
  VOID: "neutral",
};

export function InvoiceDetail({
  invoice,
  company,
}: {
  invoice: InvoiceDetailData;
  company: CompanyInfo;
}) {
  const { t, locale } = useI18n();
  const { can } = useSession();
  const router = useRouter();
  const [voidOpen, setVoidOpen] = useState(false);

  return (
    <div>
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href="/invoices" className="flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowRight size={16} className="rtl:rotate-180" /> {t("common.back")}
        </Link>
        <div className="flex gap-2">
          {invoice.status !== "VOID" && can("INVOICES_MANAGE") && (
            <Button variant="ghost" onClick={() => setVoidOpen(true)}>
              <Ban size={16} /> {t("invoices.voidInvoice")}
            </Button>
          )}
          <Button onClick={() => window.print()}>
            <Printer size={16} /> {t("common.print")}
          </Button>
        </div>
      </div>

      <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-white p-6 shadow-sm print:max-w-full print:border-0 print:p-0 print:shadow-none">
        <div className="flex items-start justify-between gap-4 border-b border-dashed border-border pb-4">
          <div className="flex items-center gap-3">
            <UmmaLogo size={48} />
            <div>
              <p className="text-sm font-bold text-brand-navy">
                {locale === "ar" ? company.nameAr : company.nameEn}
              </p>
              {company.phone && (
                <p className="text-xs text-muted" dir="ltr">
                  {company.phone}
                </p>
              )}
              {company.address && <p className="text-xs text-muted">{company.address}</p>}
            </div>
          </div>
          <MonoImplantLogo size={20} />
        </div>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold">{t("invoices.receiptTitle")}</h1>
            <p className="font-mono text-sm text-muted">{invoice.invoiceNumber}</p>
            <p className="text-xs text-muted">
              {new Date(invoice.issuedAt).toLocaleDateString(locale === "ar" ? "en-GB" : "en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <Badge tone={statusTone[invoice.status]}>{t(`invoices.statuses.${invoice.status}`)}</Badge>
        </div>

        <div className="mt-4 rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-muted">{t("invoices.billedTo")}</p>
          <p className="font-semibold">{invoice.doctor.fullName}</p>
          {invoice.doctor.clinicName && <p className="text-sm text-muted">{invoice.doctor.clinicName}</p>}
          {invoice.doctor.phone && (
            <p className="text-xs text-muted" dir="ltr">
              {invoice.doctor.phone}
            </p>
          )}
        </div>

        <table className="mt-4 w-full text-sm">
          <thead className="border-b border-border text-xs font-semibold text-muted">
            <tr>
              <th className="py-2 text-start">{t("products.product")}</th>
              <th className="py-2 text-end">{t("common.quantity")}</th>
              <th className="py-2 text-end">{t("common.unitPrice")}</th>
              <th className="py-2 text-end">{t("common.total")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {invoice.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2">
                  <p className="font-medium">{locale === "ar" ? item.product.nameAr : item.product.nameEn}</p>
                  <p className="font-mono text-xs text-muted">{item.product.code}</p>
                </td>
                <td className="py-2 text-end">{item.quantity}</td>
                <td className="py-2 text-end">{formatMoney(item.unitPrice, invoice.currency, locale)}</td>
                <td className="py-2 text-end font-medium">
                  {formatMoney(item.lineTotal, invoice.currency, locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ms-auto mt-4 max-w-xs space-y-1 text-sm">
          <Row label={t("stockOut.subtotal")} value={formatMoney(invoice.subtotal, invoice.currency, locale)} />
          {Number(invoice.discount) > 0 && (
            <Row label={t("stockOut.discount")} value={`- ${formatMoney(invoice.discount, invoice.currency, locale)}`} />
          )}
          <Row
            label={t("stockOut.totalAmount")}
            value={formatMoney(invoice.totalAmount, invoice.currency, locale)}
            bold
          />
          <Row label={t("invoices.amountPaid")} value={formatMoney(invoice.amountPaid, invoice.currency, locale)} />
          <Row
            label={t("invoices.balanceDue")}
            value={formatMoney(invoice.balanceDue, invoice.currency, locale)}
            bold
            danger={Number(invoice.balanceDue) > 0}
          />
        </div>

        {invoice.notes && (
          <p className="mt-4 rounded-lg bg-slate-50 p-2.5 text-xs text-muted">{invoice.notes}</p>
        )}

        {invoice.status === "VOID" && invoice.voidReason && (
          <p className="mt-4 rounded-lg bg-red-50 p-2.5 text-xs text-brand-red">
            {t("invoices.voidInvoice")}: {invoice.voidReason}
          </p>
        )}

        <div className="mt-6 border-t border-dashed border-border pt-4 text-center text-xs text-muted">
          {locale === "ar" ? company.invoiceFooterAr : company.invoiceFooterEn}
          {invoice.issuedByUser && (
            <p className="mt-1">
              {t("invoices.issuedBy")}: {invoice.issuedByUser.name}
            </p>
          )}
        </div>
      </div>

      {invoice.payments.length > 0 && (
        <Card className="no-print mx-auto mt-5 max-w-2xl">
          <h2 className="mb-2 text-sm font-bold">{t("doctors.ledger")}</h2>
          <ul className="divide-y divide-border text-sm">
            {invoice.payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2">
                <span className="text-muted">{new Date(p.date).toLocaleDateString("en-GB")}</span>
                <span className="font-medium">{formatMoney(p.amount, p.currency as "USD" | "IQD", locale)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {voidOpen && (
        <VoidModal
          invoiceId={invoice.id}
          onClose={() => setVoidOpen(false)}
          onDone={() => {
            setVoidOpen(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function Row({ label, value, bold, danger }: { label: string; value: string; bold?: boolean; danger?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${bold ? "font-bold" : ""} ${danger ? "text-brand-red" : ""}`}>
      <span className={bold ? "" : "text-muted"}>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function VoidModal({
  invoiceId,
  onClose,
  onDone,
}: {
  invoiceId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim()) {
      setError(t("common.requiredField"));
      return;
    }
    setLoading(true);
    try {
      await apiFetch(`/api/invoices/${invoiceId}/void`, { json: { reason: reason.trim() } });
      onDone();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-brand-red">{t("invoices.voidInvoice")}</h2>
        <form onSubmit={onSubmit} className="space-y-3">
          <Textarea rows={3} required value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("common.notes")} />
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" variant="danger" disabled={loading} className="flex-1">
              {loading && <Loader2 size={16} className="animate-spin" />}
              {t("common.confirm")}
            </Button>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("common.cancel")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
