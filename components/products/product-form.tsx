"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Input, Select, Textarea, Button } from "@/components/ui";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { PRODUCT_CATEGORIES } from "@/components/products/product-types";

export interface ProductFormValues {
  code: string;
  category: string;
  nameAr: string;
  nameEn: string;
  diameterMm: string;
  lengthMm: string;
  defaultPriceUSD: string;
  defaultPriceIQD: string;
  lowStockThreshold: string;
  notes: string;
}

const empty: ProductFormValues = {
  code: "",
  category: "ACCESSORY",
  nameAr: "",
  nameEn: "",
  diameterMm: "",
  lengthMm: "",
  defaultPriceUSD: "0",
  defaultPriceIQD: "",
  lowStockThreshold: "5",
  notes: "",
};

function toNumberOrNull(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function ProductForm({
  productId,
  initial,
}: {
  productId?: string;
  initial?: Partial<ProductFormValues>;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [values, setValues] = useState<ProductFormValues>({ ...empty, ...initial });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof ProductFormValues>(key: K, v: ProductFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const payload = {
      ...(productId ? {} : { code: values.code.trim() }),
      category: values.category,
      nameAr: values.nameAr.trim(),
      nameEn: values.nameEn.trim(),
      diameterMm: toNumberOrNull(values.diameterMm),
      lengthMm: toNumberOrNull(values.lengthMm),
      defaultPriceUSD: Number(values.defaultPriceUSD || 0),
      defaultPriceIQD: toNumberOrNull(values.defaultPriceIQD),
      lowStockThreshold: Number(values.lowStockThreshold || 5),
      notes: values.notes.trim() || null,
    };

    try {
      if (productId) {
        await apiFetch(`/api/products/${productId}`, { method: "PATCH", json: payload });
        router.push(`/products/${productId}`);
      } else {
        const res = await apiFetch<{ item: { id: string } }>("/api/products", { json: payload });
        router.push(`/products/${res.item.id}`);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("common.code")}>
          <Input
            required
            disabled={!!productId}
            value={values.code}
            onChange={(e) => set("code", e.target.value)}
          />
        </Field>
        <Field label={t("products.category")}>
          <Select value={values.category} onChange={(e) => set("category", e.target.value)}>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`products.categories.${c}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("products.nameAr")}>
          <Input required dir="rtl" value={values.nameAr} onChange={(e) => set("nameAr", e.target.value)} />
        </Field>
        <Field label={t("products.nameEn")}>
          <Input required dir="ltr" value={values.nameEn} onChange={(e) => set("nameEn", e.target.value)} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Field label={t("products.diameter")}>
          <Input type="number" step="0.01" value={values.diameterMm} onChange={(e) => set("diameterMm", e.target.value)} />
        </Field>
        <Field label={t("products.length")}>
          <Input type="number" step="0.01" value={values.lengthMm} onChange={(e) => set("lengthMm", e.target.value)} />
        </Field>
        <Field label={t("products.defaultPriceUsd")}>
          <Input type="number" step="0.01" min="0" value={values.defaultPriceUSD} onChange={(e) => set("defaultPriceUSD", e.target.value)} />
        </Field>
        <Field label={t("products.defaultPriceIqd")}>
          <Input type="number" step="1" min="0" value={values.defaultPriceIQD} onChange={(e) => set("defaultPriceIQD", e.target.value)} />
        </Field>
      </div>

      <Field label={t("products.lowStockThreshold")}>
        <Input
          type="number"
          min="0"
          className="max-w-[160px]"
          value={values.lowStockThreshold}
          onChange={(e) => set("lowStockThreshold", e.target.value)}
        />
      </Field>

      <Field label={t("common.notes")}>
        <Textarea rows={3} value={values.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}

      <div className="flex gap-2">
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 size={16} className="animate-spin" />}
          {t("common.save")}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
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
