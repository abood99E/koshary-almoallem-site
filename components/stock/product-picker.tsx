"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronDown } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { apiFetch } from "@/lib/api-client";
import type { ProductListItem } from "@/components/products/product-types";

export function useProductCatalogue() {
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<{ items: ProductListItem[] }>("/api/products?pageSize=500", { method: "GET" })
      .then((res) => {
        if (active) setProducts(res.items);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return { products, loading };
}

export function ProductPicker({
  products,
  value,
  onChange,
  placeholder,
}: {
  products: ProductListItem[];
  value: ProductListItem | null;
  onChange: (p: ProductListItem) => void;
  placeholder?: string;
}) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 60);
    return products
      .filter(
        (p) =>
          p.code.toLowerCase().includes(q) ||
          p.nameAr.includes(query) ||
          p.nameEn.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [products, query]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-lg border border-border bg-white px-3 py-2.5 text-sm"
      >
        {value ? (
          <span className="truncate text-start">
            <span className="font-mono text-xs text-muted">{value.code}</span>{" "}
            {locale === "ar" ? value.nameAr : value.nameEn}
          </span>
        ) : (
          <span className="text-slate-400">{placeholder ?? t("stockIn.selectProduct")}</span>
        )}
        <ChevronDown size={16} className="shrink-0 text-slate-400" />
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-border bg-white shadow-lg">
          <div className="relative border-b border-border p-2">
            <Search size={15} className="absolute inset-y-0 my-auto ms-4 text-slate-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("common.search")}
              className="w-full rounded-md border border-border py-1.5 ps-8 pe-2 text-sm outline-none"
            />
          </div>
          <div className="max-h-64 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-muted">{t("common.noResults")}</p>
            ) : (
              filtered.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onChange(p);
                    setOpen(false);
                    setQuery("");
                  }}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-sm hover:bg-slate-50"
                >
                  <span className="truncate">
                    <span className="font-mono text-xs text-muted">{p.code}</span>{" "}
                    {locale === "ar" ? p.nameAr : p.nameEn}
                  </span>
                  <span className="shrink-0 text-xs text-muted">{p.stockOnHand}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
