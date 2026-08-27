"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, X, Loader2 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { useSession } from "@/components/session-provider";
import { PageHeader } from "@/components/page-header";
import { Button, Card, Input, Select, Textarea } from "@/components/ui";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { formatMoney, toNumber } from "@/lib/money";
import { DoctorForm } from "@/components/doctors/doctor-form";

export interface DoctorDetailData {
  id: string;
  fullName: string;
  clinicName: string | null;
  phone: string | null;
  secondaryPhone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  notes: string | null;
  balanceUSD: string;
  balanceIQD: string;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    currency: "USD" | "IQD";
    totalAmount: string;
    amountPaid: string;
    balanceDue: string;
    status: string;
    issuedAt: string;
  }>;
  payments: Array<{
    id: string;
    amount: string;
    currency: "USD" | "IQD";
    method: string;
    date: string;
    invoiceId: string | null;
    notes: string | null;
  }>;
}

type LedgerEntry = {
  date: string;
  kind: "invoice" | "payment";
  label: string;
  href?: string;
  debit: number; // increases balance (invoice)
  credit: number; // decreases balance (payment)
};

function buildLedger(doctor: DoctorDetailData, currency: "USD" | "IQD"): LedgerEntry[] {
  const invoiceEntries: LedgerEntry[] = doctor.invoices
    .filter((i) => i.currency === currency && i.status !== "VOID")
    .map((i) => ({
      date: i.issuedAt,
      kind: "invoice",
      label: i.invoiceNumber,
      href: `/invoices/${i.id}`,
      debit: toNumber(i.totalAmount),
      credit: 0,
    }));
  const paymentEntries: LedgerEntry[] = doctor.payments
    .filter((p) => p.currency === currency)
    .map((p) => ({
      date: p.date,
      kind: "payment",
      label: p.invoiceId ? "دفعة على فاتورة" : "دفعة عامة",
      debit: 0,
      credit: toNumber(p.amount),
    }));
  return [...invoiceEntries, ...paymentEntries].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
}

export function DoctorDetail({ doctor }: { doctor: DoctorDetailData }) {
  const { t, locale } = useI18n();
  const { can } = useSession();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const usdLedger = useMemo(() => buildLedger(doctor, "USD"), [doctor]);
  const iqdLedger = useMemo(() => buildLedger(doctor, "IQD"), [doctor]);
  const hasUsdActivity = usdLedger.length > 0 || toNumber(doctor.balanceUSD) !== 0;
  const hasIqdActivity = iqdLedger.length > 0 || toNumber(doctor.balanceIQD) !== 0;

  if (editing) {
    return (
      <div>
        <PageHeader
          title={t("doctors.editDoctor")}
          actions={
            <Button variant="ghost" onClick={() => setEditing(false)}>
              <X size={16} /> {t("common.cancel")}
            </Button>
          }
        />
        <DoctorForm
          doctorId={doctor.id}
          initial={{
            fullName: doctor.fullName,
            clinicName: doctor.clinicName ?? "",
            phone: doctor.phone ?? "",
            secondaryPhone: doctor.secondaryPhone ?? "",
            email: doctor.email ?? "",
            address: doctor.address ?? "",
            city: doctor.city ?? "",
            notes: doctor.notes ?? "",
          }}
          onSaved={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={doctor.fullName}
        subtitle={doctor.clinicName ?? undefined}
        actions={
          <div className="flex gap-2">
            {can("PAYMENTS_MANAGE") && (
              <Button variant="secondary" onClick={() => setPayOpen(true)}>
                <Plus size={16} /> {t("doctors.addPayment")}
              </Button>
            )}
            {can("DOCTORS_MANAGE") && (
              <Button variant="ghost" onClick={() => setEditing(true)}>
                <Pencil size={16} /> {t("common.edit")}
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-xs text-muted">{t("doctors.balanceUsd")}</p>
          <p className={`mt-1 text-lg font-bold ${toNumber(doctor.balanceUSD) > 0 ? "text-brand-red" : "text-success"}`}>
            {formatMoney(doctor.balanceUSD, "USD", locale)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-muted">{t("doctors.balanceIqd")}</p>
          <p className={`mt-1 text-lg font-bold ${toNumber(doctor.balanceIQD) > 0 ? "text-brand-red" : "text-success"}`}>
            {formatMoney(doctor.balanceIQD, "IQD", locale)}
          </p>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          {doctor.phone && (
            <p>
              <span className="text-muted">{t("common.phone")}: </span>
              <span dir="ltr">{doctor.phone}</span>
            </p>
          )}
          {doctor.email && (
            <p>
              <span className="text-muted">{t("common.email")}: </span>
              {doctor.email}
            </p>
          )}
          {doctor.city && (
            <p>
              <span className="text-muted">{t("common.address")}: </span>
              {doctor.city} {doctor.address}
            </p>
          )}
        </div>
      </Card>

      {hasUsdActivity && <LedgerTable title={`${t("doctors.ledger")} — USD`} entries={usdLedger} currency="USD" locale={locale} />}
      {hasIqdActivity && <LedgerTable title={`${t("doctors.ledger")} — IQD`} entries={iqdLedger} currency="IQD" locale={locale} />}
      {!hasUsdActivity && !hasIqdActivity && (
        <Card className="mt-5">
          <p className="py-6 text-center text-sm text-muted">{t("common.noResults")}</p>
        </Card>
      )}

      {payOpen && (
        <PaymentModal
          doctorId={doctor.id}
          invoices={doctor.invoices.filter((i) => i.status !== "VOID" && i.status !== "PAID")}
          onClose={() => setPayOpen(false)}
          onSaved={() => {
            setPayOpen(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function LedgerTable({
  title,
  entries,
  currency,
  locale,
}: {
  title: string;
  entries: LedgerEntry[];
  currency: "USD" | "IQD";
  locale: "ar" | "en";
}) {
  const { t } = useI18n();
  const router = useRouter();
  let running = 0;
  return (
    <div className="mt-5">
      <h2 className="mb-3 text-sm font-bold">{title}</h2>
      <Card className="overflow-hidden !p-0">
        <div className="table-scroll">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-muted">
              <tr>
                <th className="px-4 py-3 text-start">{t("common.date")}</th>
                <th className="px-4 py-3 text-start">{t("common.notes")}</th>
                <th className="px-4 py-3 text-end">{t("invoices.title")}</th>
                <th className="px-4 py-3 text-end">{t("doctors.addPayment")}</th>
                <th className="px-4 py-3 text-end">{t("common.total")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map((e, idx) => {
                running += e.debit - e.credit;
                return (
                  <tr
                    key={idx}
                    onClick={e.href ? () => router.push(e.href!) : undefined}
                    className={e.href ? "cursor-pointer hover:bg-slate-50" : ""}
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                      {new Date(e.date).toLocaleDateString("en-GB")}
                    </td>
                    <td className="px-4 py-3">
                      {e.href ? <span className="text-brand-navy hover:underline">{e.label}</span> : e.label}
                    </td>
                    <td className="px-4 py-3 text-end text-brand-red">
                      {e.debit ? formatMoney(e.debit, currency, locale) : "—"}
                    </td>
                    <td className="px-4 py-3 text-end text-success">
                      {e.credit ? formatMoney(e.credit, currency, locale) : "—"}
                    </td>
                    <td className="px-4 py-3 text-end font-semibold">{formatMoney(running, currency, locale)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function PaymentModal({
  doctorId,
  invoices,
  onClose,
  onSaved,
}: {
  doctorId: string;
  invoices: DoctorDetailData["invoices"];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"USD" | "IQD">("USD");
  const [invoiceId, setInvoiceId] = useState("");
  const [method, setMethod] = useState<"CASH" | "BANK_TRANSFER" | "OTHER">("CASH");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const eligibleInvoices = invoices.filter((i) => i.currency === currency);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError(t("common.requiredField"));
      return;
    }
    setLoading(true);
    try {
      await apiFetch(`/api/doctors/${doctorId}/payments`, {
        json: {
          amount: amt,
          currency,
          invoiceId: invoiceId || null,
          method,
          notes: notes.trim() || null,
        },
      });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-5 sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold">{t("doctors.addPayment")}</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-foreground">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                {t("doctors.paymentAmount")}
              </label>
              <Input type="number" min="0" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">{t("common.currency")}</label>
              <Select value={currency} onChange={(e) => setCurrency(e.target.value as "USD" | "IQD")}>
                <option value="USD">USD</option>
                <option value="IQD">IQD</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">{t("invoices.title")}</label>
            <Select value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)} className="w-full">
              <option value="">{t("doctors.generalCredit")}</option>
              {eligibleInvoices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.invoiceNumber} — {formatMoney(i.balanceDue, i.currency, "ar")}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">{t("doctors.paymentMethod")}</label>
            <Select value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className="w-full">
              <option value="CASH">{t("doctors.methods.CASH")}</option>
              <option value="BANK_TRANSFER">{t("doctors.methods.BANK_TRANSFER")}</option>
              <option value="OTHER">{t("doctors.methods.OTHER")}</option>
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">{t("common.notes")}</label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}

          <div className="flex gap-2 pt-1">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading && <Loader2 size={16} className="animate-spin" />}
              {t("common.save")}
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
