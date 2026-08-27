"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, Input } from "@/components/ui";
import { apiFetch, ApiClientError } from "@/lib/api-client";

export interface StockCountItemData {
  id: string;
  systemQuantity: number;
  countedQuantity: number | null;
  variance: number | null;
  product: { code: string; nameAr: string; nameEn: string; category: string };
}

export interface StockCountData {
  id: string;
  title: string;
  status: "DRAFT" | "FINALIZED";
  month: number;
  year: number;
  items: StockCountItemData[];
}

export function StockCountDetail({ count }: { count: StockCountData }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [items, setItems] = useState(count.items);
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [finalizing, setFinalizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const readOnly = count.status === "FINALIZED";
  const countedCount = items.filter((i) => i.countedQuantity !== null).length;

  async function saveRow(itemId: string, value: string) {
    const parsed = value === "" ? null : Math.max(0, Math.trunc(Number(value)));
    setItems((prev) =>
      prev.map((i) =>
        i.id === itemId
          ? { ...i, countedQuantity: parsed, variance: parsed === null ? null : parsed - i.systemQuantity }
          : i
      )
    );
    setSaving((s) => ({ ...s, [itemId]: true }));
    try {
      await apiFetch(`/api/stock-count/${count.id}`, {
        method: "PATCH",
        json: { items: [{ id: itemId, countedQuantity: parsed }] },
      });
    } catch {
      // non-fatal: value stays in local state, user can retry via blur again
    } finally {
      setSaving((s) => ({ ...s, [itemId]: false }));
    }
  }

  const allCounted = useMemo(() => items.every((i) => i.countedQuantity !== null), [items]);

  async function finalize() {
    if (!confirm(t("stockCount.finalizeWarning"))) return;
    setFinalizing(true);
    setError(null);
    try {
      await apiFetch(`/api/stock-count/${count.id}/finalize`, { json: {} });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setFinalizing(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={count.title}
        subtitle={`${countedCount}/${items.length} ${t("stockCount.countedQty")}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={count.status === "DRAFT" ? "warning" : "success"}>
              {t(`stockCount.${count.status === "DRAFT" ? "draft" : "finalized"}`)}
            </Badge>
            {!readOnly && (
              <Button onClick={finalize} disabled={!allCounted || finalizing}>
                {finalizing ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                {t("stockCount.finalize")}
              </Button>
            )}
          </div>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}

      <Card className="overflow-hidden !p-0">
        <div className="table-scroll">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-muted">
              <tr>
                <th className="px-4 py-3 text-start">{t("products.product")}</th>
                <th className="px-4 py-3 text-end">{t("stockCount.systemQty")}</th>
                <th className="px-4 py-3 text-end">{t("stockCount.countedQty")}</th>
                <th className="px-4 py-3 text-end">{t("stockCount.variance")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{locale === "ar" ? item.product.nameAr : item.product.nameEn}</p>
                    <p className="font-mono text-xs text-muted">{item.product.code}</p>
                  </td>
                  <td className="px-4 py-3 text-end text-muted">{item.systemQuantity}</td>
                  <td className="px-4 py-3 text-end">
                    {readOnly ? (
                      item.countedQuantity
                    ) : (
                      <div className="flex items-center justify-end gap-1.5">
                        {saving[item.id] && <Save size={12} className="animate-pulse text-muted" />}
                        <Input
                          type="number"
                          min="0"
                          defaultValue={item.countedQuantity ?? ""}
                          onBlur={(e) => saveRow(item.id, e.target.value)}
                          className="w-24 text-end"
                        />
                      </div>
                    )}
                  </td>
                  <td
                    className={`px-4 py-3 text-end font-semibold ${
                      item.variance == null
                        ? "text-muted"
                        : item.variance === 0
                          ? "text-success"
                          : "text-brand-red"
                    }`}
                  >
                    {item.variance == null ? "—" : item.variance > 0 ? `+${item.variance}` : item.variance}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
