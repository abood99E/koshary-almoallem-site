"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { PageHeader } from "@/components/page-header";
import { Input, Select, Textarea, Button, Card } from "@/components/ui";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { ProductPicker, useProductCatalogue } from "@/components/stock/product-picker";
import { DoctorPicker, useDoctorDirectory } from "@/components/doctors/doctor-picker";
import type { ProductListItem } from "@/components/products/product-types";
import { formatMoney } from "@/lib/money";
import type { DoctorOption } from "@/components/doctors/doctor-picker";

interface Line {
  key: string;
  product: ProductListItem | null;
  quantity: string;
  unitPrice: string;
}

function newLine(): Line {
  return { key: crypto.randomUUID(), product: null, quantity: "1", unitPrice: "" };
}

export function StockOutForm({ currentRate }: { currentRate: number }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const { products } = useProductCatalogue();
  const { doctors } = useDoctorDirectory();

  const [doctor, setDoctor] = useState<DoctorOption | null>(null);
  const [currency, setCurrency] = useState<"USD" | "IQD">("USD");
  const [discount, setDiscount] = useState("0");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([newLine()]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function updateLine(key: string, patch: Partial<Line>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function onProductChosen(key: string, product: ProductListItem) {
    const price =
      currency === "USD" ? product.defaultPriceUSD : product.defaultPriceIQD ?? product.defaultPriceUSD;
    updateLine(key, { product, unitPrice: price ? String(price) : "" });
  }

  const subtotal = useMemo(
    () =>
      lines.reduce((sum, l) => {
        const qty = Number(l.quantity) || 0;
        const price = Number(l.unitPrice) || 0;
        return sum + qty * price;
      }, 0),
    [lines]
  );
  const discountNum = Number(discount) || 0;
  const total = Math.max(0, subtotal - discountNum);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!doctor) {
      setError(t("stockOut.selectDoctor"));
      return;
    }
    const validLines = lines.filter((l) => l.product && Number(l.quantity) > 0);
    if (validLines.length === 0) {
      setError(t("common.requiredField"));
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ item: { id: string } }>("/api/stock-out", {
        json: {
          doctorId: doctor.id,
          currency,
          discount: discountNum,
          notes: notes.trim() || null,
          items: validLines.map((l) => ({
            productId: l.product!.id,
            quantity: Number(l.quantity),
            unitPrice: Number(l.unitPrice) || 0,
          })),
        },
      });
      router.push(`/invoices/${res.item.id}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.message.startsWith("insufficientStock:")) {
        const code = err.message.split(":")[1];
        setError(`${t("stockOut.insufficientStock")} (${code})`);
      } else {
        setError(err instanceof ApiClientError ? err.message : t("common.error"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("stockOut.title")} />

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label={t("stockOut.selectDoctor")}>
            <DoctorPicker doctors={doctors} value={doctor} onChange={setDoctor} />
          </Field>
          <Field label={t("stockOut.invoiceCurrency")}>
            <Select value={currency} onChange={(e) => setCurrency(e.target.value as "USD" | "IQD")}>
              <option value="USD">USD — دولار</option>
              <option value="IQD">IQD — دينار</option>
            </Select>
          </Field>
          <Field label={`${t("stockOut.exchangeRate")} (1 USD)`}>
            <Input disabled value={currentRate} />
          </Field>
        </div>

        <Card className="!p-0 overflow-visible">
          <div className="divide-y divide-border">
            {lines.map((line, idx) => (
              <div key={line.key} className="grid grid-cols-1 items-end gap-3 p-3 sm:grid-cols-[1fr_110px_140px_40px]">
                <Field label={idx === 0 ? t("stockIn.selectProduct") : ""}>
                  <ProductPicker
                    products={products}
                    value={line.product}
                    onChange={(p) => onProductChosen(line.key, p)}
                  />
                </Field>
                <Field label={idx === 0 ? t("common.quantity") : ""}>
                  <Input
                    type="number"
                    min="1"
                    value={line.quantity}
                    onChange={(e) => updateLine(line.key, { quantity: e.target.value })}
                  />
                </Field>
                <Field label={idx === 0 ? t("common.unitPrice") : ""}>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.unitPrice}
                    onChange={(e) => updateLine(line.key, { unitPrice: e.target.value })}
                  />
                </Field>
                <button
                  type="button"
                  onClick={() => setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== line.key) : prev))}
                  className="mb-0.5 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-brand-red"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
          <div className="border-t border-border p-3">
            <Button type="button" variant="ghost" onClick={() => setLines((prev) => [...prev, newLine()])}>
              <Plus size={16} /> {t("stockOut.addLine")}
            </Button>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t("common.notes")}>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <Card>
            <div className="flex items-center justify-between py-1 text-sm">
              <span className="text-muted">{t("stockOut.subtotal")}</span>
              <span className="font-medium">{formatMoney(subtotal, currency, locale)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 py-1 text-sm">
              <span className="text-muted">{t("stockOut.discount")}</span>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="max-w-[140px] text-end"
              />
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-base font-bold">
              <span>{t("stockOut.totalAmount")}</span>
              <span className="text-brand-navy">{formatMoney(total, currency, locale)}</span>
            </div>
          </Card>
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}

        <Button type="submit" disabled={loading}>
          {loading && <Loader2 size={16} className="animate-spin" />}
          {t("stockOut.confirmStockOut")}
        </Button>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>}
      {children}
    </label>
  );
}
