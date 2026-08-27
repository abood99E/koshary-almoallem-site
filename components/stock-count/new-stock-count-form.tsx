"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Input, Select, Button } from "@/components/ui";
import { apiFetch, ApiClientError } from "@/lib/api-client";

const MONTHS_AR = [
  "كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران",
  "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول",
];
const MONTHS_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function NewStockCountForm() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [title, setTitle] = useState(
    `${locale === "ar" ? "جرد" : "Inventory"} ${(locale === "ar" ? MONTHS_AR : MONTHS_EN)[now.getMonth()]} ${now.getFullYear()}`
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ item: { id: string } }>("/api/stock-count", {
        json: { title, month, year },
      });
      router.push(`/stock-count/${res.item.id}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-700">{t("common.name")}</span>
        <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">
            {locale === "ar" ? "الشهر" : "Month"}
          </span>
          <Select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {(locale === "ar" ? MONTHS_AR : MONTHS_EN).map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">
            {locale === "ar" ? "السنة" : "Year"}
          </span>
          <Input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} />
        </label>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}

      <Button type="submit" disabled={loading}>
        {loading && <Loader2 size={16} className="animate-spin" />}
        {t("stockCount.newCount")}
      </Button>
    </form>
  );
}
