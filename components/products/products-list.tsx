"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search, Plus } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { useSession } from "@/components/session-provider";
import { PageHeader } from "@/components/page-header";
import { Badge, Input, Select, Button, Card, EmptyState } from "@/components/ui";
import { apiFetch } from "@/lib/api-client";
import { formatMoney } from "@/lib/money";
import { PRODUCT_CATEGORIES, type ProductListItem } from "@/components/products/product-types";

export function ProductsList() {
  const { t, locale } = useI18n();
  const { can } = useSession();
  const [items, setItems] = useState<ProductListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ pageSize: "200" });
      if (q) params.set("q", q);
      if (category !== "ALL") params.set("category", category);
      const res = await apiFetch<{ items: ProductListItem[]; total: number }>(
        `/api/products?${params.toString()}`,
        { method: "GET" }
      );
      setItems(res.items);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [q, category]);

  useEffect(() => {
    const timeout = setTimeout(load, 250);
    return () => clearTimeout(timeout);
  }, [load]);

  return (
    <div>
      <PageHeader
        title={t("products.title")}
        subtitle={`${total} ${t("common.total")}`}
        actions={
          can("PRODUCTS_MANAGE") ? (
            <Link href="/products/new">
              <Button>
                <Plus size={16} /> {t("products.addProduct")}
              </Button>
            </Link>
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute inset-y-0 my-auto ms-3 text-slate-400" />
          <Input
            placeholder={t("common.search")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="ps-9"
          />
        </div>
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="ALL">{t("common.all")}</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(`products.categories.${c}`)}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted">{t("common.loading")}</p>
      ) : items.length === 0 ? (
        <EmptyState text={t("common.noResults")} />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden !p-0 md:block">
            <div className="table-scroll">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-start text-xs font-semibold text-muted">
                  <tr>
                    <th className="px-4 py-3 text-start">{t("common.code")}</th>
                    <th className="px-4 py-3 text-start">{t("products.product")}</th>
                    <th className="px-4 py-3 text-start">{t("products.category")}</th>
                    <th className="px-4 py-3 text-end">{t("products.diameter")}</th>
                    <th className="px-4 py-3 text-end">{t("products.length")}</th>
                    <th className="px-4 py-3 text-end">{t("products.inStock")}</th>
                    <th className="px-4 py-3 text-end">{t("products.defaultPriceUsd")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((p) => (
                    <ProductRow key={p.id} p={p} locale={locale} t={t} />
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {items.map((p) => (
              <ProductCardMobile key={p.id} p={p} locale={locale} t={t} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function stockTone(p: ProductListItem): "danger" | "warning" | "success" {
  if (p.stockOnHand <= 0) return "danger";
  if (p.stockOnHand <= p.lowStockThreshold) return "warning";
  return "success";
}

function ProductRow({
  p,
  locale,
  t,
}: {
  p: ProductListItem;
  locale: "ar" | "en";
  t: (k: string) => string;
}) {
  return (
    <tr className="hover:bg-slate-50">
      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted">
        <Link href={`/products/${p.id}`} className="hover:underline">
          {p.code}
        </Link>
      </td>
      <td className="px-4 py-3">
        <Link href={`/products/${p.id}`} className="font-medium hover:underline">
          {locale === "ar" ? p.nameAr : p.nameEn}
        </Link>
      </td>
      <td className="px-4 py-3 text-muted">{t(`products.categories.${p.category}`)}</td>
      <td className="px-4 py-3 text-end">{p.diameterMm ? `Ø${p.diameterMm}` : "—"}</td>
      <td className="px-4 py-3 text-end">{p.lengthMm ? `${p.lengthMm}mm` : "—"}</td>
      <td className="px-4 py-3 text-end">
        <Badge tone={stockTone(p)}>{p.stockOnHand}</Badge>
      </td>
      <td className="px-4 py-3 text-end font-medium">{formatMoney(p.defaultPriceUSD, "USD", locale)}</td>
    </tr>
  );
}

function ProductCardMobile({
  p,
  locale,
  t,
}: {
  p: ProductListItem;
  locale: "ar" | "en";
  t: (k: string) => string;
}) {
  return (
    <Link href={`/products/${p.id}`}>
      <Card className="active:bg-slate-50">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{locale === "ar" ? p.nameAr : p.nameEn}</p>
            <p className="font-mono text-xs text-muted">{p.code}</p>
          </div>
          <Badge tone={stockTone(p)}>{p.stockOnHand}</Badge>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-muted">
          <span>{t(`products.categories.${p.category}`)}</span>
          <span className="font-medium text-foreground">
            {formatMoney(p.defaultPriceUSD, "USD", locale)}
          </span>
        </div>
      </Card>
    </Link>
  );
}
