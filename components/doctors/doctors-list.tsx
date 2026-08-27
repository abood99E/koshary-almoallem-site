"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search, Plus } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { useSession } from "@/components/session-provider";
import { PageHeader } from "@/components/page-header";
import { Badge, Input, Button, Card, EmptyState } from "@/components/ui";
import { apiFetch } from "@/lib/api-client";
import { formatMoney, toNumber } from "@/lib/money";

interface DoctorRow {
  id: string;
  fullName: string;
  clinicName: string | null;
  phone: string | null;
  balanceUSD: string;
  balanceIQD: string;
}

export function DoctorsList() {
  const { t, locale } = useI18n();
  const { can } = useSession();
  const [items, setItems] = useState<DoctorRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      const res = await apiFetch<{ items: DoctorRow[] }>(`/api/doctors?${params.toString()}`, {
        method: "GET",
      });
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    const timeout = setTimeout(load, 250);
    return () => clearTimeout(timeout);
  }, [load]);

  return (
    <div>
      <PageHeader
        title={t("doctors.title")}
        actions={
          can("DOCTORS_MANAGE") ? (
            <Link href="/doctors/new">
              <Button>
                <Plus size={16} /> {t("doctors.addDoctor")}
              </Button>
            </Link>
          ) : undefined
        }
      />

      <div className="relative mb-4 max-w-sm">
        <Search size={16} className="absolute inset-y-0 my-auto ms-3 text-slate-400" />
        <Input placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} className="ps-9" />
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted">{t("common.loading")}</p>
      ) : items.length === 0 ? (
        <EmptyState text={t("common.noResults")} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((d) => (
            <Link key={d.id} href={`/doctors/${d.id}`}>
              <Card className="h-full active:bg-slate-50">
                <p className="font-semibold">{d.fullName}</p>
                {d.clinicName && <p className="text-xs text-muted">{d.clinicName}</p>}
                {d.phone && <p className="mt-1 text-xs text-muted" dir="ltr">{d.phone}</p>}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {toNumber(d.balanceUSD) > 0 && (
                    <Badge tone="danger">{formatMoney(d.balanceUSD, "USD", locale)}</Badge>
                  )}
                  {toNumber(d.balanceIQD) > 0 && (
                    <Badge tone="danger">{formatMoney(d.balanceIQD, "IQD", locale)}</Badge>
                  )}
                  {toNumber(d.balanceUSD) <= 0 && toNumber(d.balanceIQD) <= 0 && (
                    <Badge tone="success">{t("doctors.owesUs")}: 0</Badge>
                  )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
