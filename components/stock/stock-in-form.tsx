"use client";

import { useState } from "react";
import { Loader2, PackageCheck } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { PageHeader } from "@/components/page-header";
import { Input, Textarea, Button, Card } from "@/components/ui";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { ProductPicker, useProductCatalogue } from "@/components/stock/product-picker";
import type { ProductListItem } from "@/components/products/product-types";

interface SessionEntry {
  id: string;
  code: string;
  name: string;
  quantity: number;
  lotNumber: string;
  at: string;
}

export function StockInForm() {
  const { t, locale } = useI18n();
  const { products } = useProductCatalogue();

  const [product, setProduct] = useState<ProductListItem | null>(null);
  const [quantity, setQuantity] = useState("");
  const [lotNumber, setLotNumber] = useState("");
  const [unitCostUSD, setUnitCostUSD] = useState("");
  const [supplier, setSupplier] = useState("");
  const [receivedDate, setReceivedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<SessionEntry[]>([]);

  function resetLine() {
    setProduct(null);
    setQuantity("");
    setLotNumber("");
    setUnitCostUSD("");
    setExpiryDate("");
    setNotes("");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!product) {
      setError(t("common.requiredField"));
      return;
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError(t("common.requiredField"));
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ item: { lot: { lotNumber: string } } }>("/api/stock-in", {
        json: {
          productId: product.id,
          quantityReceived: qty,
          lotNumber: lotNumber.trim() || undefined,
          unitCostUSD: unitCostUSD ? Number(unitCostUSD) : null,
          supplier: supplier.trim() || null,
          receivedDate: new Date(receivedDate).toISOString(),
          expiryDate: expiryDate ? new Date(expiryDate).toISOString() : null,
          notes: notes.trim() || null,
        },
      });

      setSession((prev) => [
        {
          id: crypto.randomUUID(),
          code: product.code,
          name: locale === "ar" ? product.nameAr : product.nameEn,
          quantity: qty,
          lotNumber: res.item.lot.lotNumber,
          at: new Date().toLocaleTimeString(locale === "ar" ? "en-GB" : "en-US"),
        },
        ...prev,
      ]);
      resetLine();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("stockIn.title")} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <form onSubmit={onSubmit} className="space-y-4 lg:col-span-2">
          <Field label={t("stockIn.selectProduct")}>
            <ProductPicker products={products} value={product} onChange={setProduct} />
          </Field>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Field label={t("stockIn.quantityReceived")}>
              <Input type="number" min="1" required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </Field>
            <Field label={`${t("products.lotNumber")} (${t("common.optional")})`}>
              <Input value={lotNumber} onChange={(e) => setLotNumber(e.target.value)} placeholder="auto" />
            </Field>
            <Field label={t("stockIn.unitCostUsd")}>
              <Input type="number" min="0" step="0.01" value={unitCostUSD} onChange={(e) => setUnitCostUSD(e.target.value)} />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label={t("stockIn.supplier")}>
              <Input value={supplier} onChange={(e) => setSupplier(e.target.value)} />
            </Field>
            <Field label={t("products.receivedDate")}>
              <Input type="date" value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} />
            </Field>
            <Field label={`${t("products.expiryDate")} (${t("common.optional")})`}>
              <Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
            </Field>
          </div>

          <Field label={t("common.notes")}>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}

          <Button type="submit" disabled={loading}>
            {loading && <Loader2 size={16} className="animate-spin" />}
            {t("stockIn.confirmStockIn")}
          </Button>
        </form>

        <Card>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
            <PackageCheck size={16} className="text-success" /> {t("dashboard.recentMovements")}
          </h2>
          {session.length === 0 ? (
            <p className="text-sm text-muted">{t("common.noResults")}</p>
          ) : (
            <ul className="max-h-[420px] space-y-2 overflow-y-auto text-sm">
              {session.map((s) => (
                <li key={s.id} className="rounded-lg border border-border p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-muted">{s.code}</span>
                    <span className="font-bold text-success">+{s.quantity}</span>
                  </div>
                  <p className="truncate text-xs">{s.name}</p>
                  <p className="text-[11px] text-muted">
                    {t("products.lotNumber")}: {s.lotNumber} · {s.at}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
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
