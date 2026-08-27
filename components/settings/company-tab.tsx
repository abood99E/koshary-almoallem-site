"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Button, Card, Input, Textarea } from "@/components/ui";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { UmmaLogo, MonoImplantLogo } from "@/components/logos";

interface CompanySettingsData {
  nameAr: string;
  nameEn: string;
  productBrandAr: string;
  productBrandEn: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  invoiceFooterAr: string | null;
  invoiceFooterEn: string | null;
  lowStockThreshold: number;
}

export function CompanyTab() {
  const { t } = useI18n();
  const [data, setData] = useState<CompanySettingsData | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ item: CompanySettingsData }>("/api/settings/company", { method: "GET" }).then((res) =>
      setData(res.item)
    );
  }, []);

  if (!data) return <p className="py-10 text-center text-sm text-muted">{t("common.loading")}</p>;

  function set<K extends keyof CompanySettingsData>(key: K, value: CompanySettingsData[K]) {
    setData((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function save() {
    if (!data) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await apiFetch("/api/settings/company", { method: "PATCH", json: data });
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-4">
      <Card>
        <p className="mb-3 text-xs font-semibold text-muted">{t("settings.logos")}</p>
        <div className="flex flex-wrap items-center gap-6">
          <UmmaLogo size={56} />
          <MonoImplantLogo size={24} />
        </div>
        <p className="mt-3 text-xs text-muted">
          الشعاران مدمجان ضمن كود التطبيق (SVG) لضمان جودة طباعة عالية دائماً — لتغييرهما يلزم تعديل برمجي.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("products.nameAr")}>
          <Input dir="rtl" value={data.nameAr} onChange={(e) => set("nameAr", e.target.value)} />
        </Field>
        <Field label={t("products.nameEn")}>
          <Input dir="ltr" value={data.nameEn} onChange={(e) => set("nameEn", e.target.value)} />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("common.phone")}>
          <Input dir="ltr" value={data.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
        </Field>
        <Field label={t("common.email")}>
          <Input dir="ltr" value={data.email ?? ""} onChange={(e) => set("email", e.target.value)} />
        </Field>
      </div>

      <Field label={t("common.address")}>
        <Input value={data.address ?? ""} onChange={(e) => set("address", e.target.value)} />
      </Field>

      <Field label={t("products.lowStockThreshold")}>
        <Input
          type="number"
          min="0"
          className="max-w-[160px]"
          value={data.lowStockThreshold}
          onChange={(e) => set("lowStockThreshold", Number(e.target.value))}
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={`${t("settings.invoiceFooter")} (AR)`}>
          <Textarea dir="rtl" rows={2} value={data.invoiceFooterAr ?? ""} onChange={(e) => set("invoiceFooterAr", e.target.value)} />
        </Field>
        <Field label={`${t("settings.invoiceFooter")} (EN)`}>
          <Textarea dir="ltr" rows={2} value={data.invoiceFooterEn ?? ""} onChange={(e) => set("invoiceFooterEn", e.target.value)} />
        </Field>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}
      {saved && <p className="rounded-lg bg-brand-green-light px-3 py-2 text-sm text-brand-green">{t("common.success")}</p>}

      <Button onClick={save} disabled={saving}>
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        {t("common.save")}
      </Button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
