"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { PageHeader } from "@/components/page-header";
import { Badge, Input, Select, Card, EmptyState } from "@/components/ui";
import { apiFetch } from "@/lib/api-client";
import { formatMoney } from "@/lib/money";

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  currency: "USD" | "IQD";
  totalAmount: string;
  balanceDue: string;
  status: string;
  issuedAt: string;
  doctor: { fullName: string; clinicName: string | null };
}

const statusTone: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  PAID: "success",
  PARTIALLY_PAID: "warning",
  UNPAID: "danger",
  VOID: "neutral",
};

export function InvoicesList() {
  const { t, locale } = useI18n();
  const [items, setItems] = useState<InvoiceRow[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (status !== "ALL") params.set("status", status);
      const res = await apiFetch<{ items: InvoiceRow[] }>(`/api/invoices?${params.toString()}`, {
        method: "GET",
      });
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    const timeout = setTimeout(load, 250);
    return () => clearTimeout(timeout);
  }, [load]);

  return (
    <div>
      <PageHeader title={t("invoices.title")} />

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute inset-y-0 my-auto ms-3 text-slate-400" />
          <Input placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} className="ps-9" />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="ALL">{t("common.all")}</option>
          {["UNPAID", "PARTIALLY_PAID", "PAID", "VOID"].map((s) => (
            <option key={s} value={s}>
              {t(`invoices.statuses.${s}`)}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted">{t("common.loading")}</p>
      ) : items.length === 0 ? (
        <EmptyState text={t("common.noResults")} />
      ) : (
        <Card className="overflow-hidden !p-0">
          <div className="table-scroll">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-muted">
                <tr>
                  <th className="px-4 py-3 text-start">{t("invoices.invoiceNumber")}</th>
                  <th className="px-4 py-3 text-start">{t("doctors.doctor")}</th>
                  <th className="px-4 py-3 text-end">{t("common.total")}</th>
                  <th className="px-4 py-3 text-end">{t("invoices.balanceDue")}</th>
                  <th className="px-4 py-3 text-center">{t("invoices.status")}</th>
                  <th className="px-4 py-3 text-end">{t("invoices.invoiceDate")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">
                      <Link href={`/invoices/${inv.id}`} className="text-brand-navy hover:underline">
                        {inv.invoiceNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{inv.doctor.fullName}</p>
                      {inv.doctor.clinicName && <p className="text-xs text-muted">{inv.doctor.clinicName}</p>}
                    </td>
                    <td className="px-4 py-3 text-end">{formatMoney(inv.totalAmount, inv.currency, locale)}</td>
                    <td className="px-4 py-3 text-end font-medium">
                      {formatMoney(inv.balanceDue, inv.currency, locale)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge tone={statusTone[inv.status]}>{t(`invoices.statuses.${inv.status}`)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-end text-xs text-muted">
                      {new Date(inv.issuedAt).toLocaleDateString("en-GB")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
