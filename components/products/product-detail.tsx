"use client";

import { useState } from "react";
import { Pencil, X } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { useSession } from "@/components/session-provider";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { ProductForm } from "@/components/products/product-form";

export interface ProductDetailData {
  id: string;
  code: string;
  category: string;
  nameAr: string;
  nameEn: string;
  diameterMm: string | null;
  lengthMm: string | null;
  defaultPriceUSD: string;
  defaultPriceIQD: string | null;
  lowStockThreshold: number;
  isActive: boolean;
  notes: string | null;
  stockOnHand: number;
  stockLots: Array<{
    id: string;
    lotNumber: string;
    quantityRemaining: number;
    unitCostUSD: string | null;
    supplier: string | null;
    receivedDate: string;
    expiryDate: string | null;
  }>;
}

export function ProductDetail({ product }: { product: ProductDetailData }) {
  const { t, locale } = useI18n();
  const { can } = useSession();
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <div>
        <PageHeader
          title={t("products.editProduct")}
          actions={
            <Button variant="ghost" onClick={() => setEditing(false)}>
              <X size={16} /> {t("common.cancel")}
            </Button>
          }
        />
        <ProductForm
          productId={product.id}
          initial={{
            code: product.code,
            category: product.category,
            nameAr: product.nameAr,
            nameEn: product.nameEn,
            diameterMm: product.diameterMm ?? "",
            lengthMm: product.lengthMm ?? "",
            defaultPriceUSD: product.defaultPriceUSD,
            defaultPriceIQD: product.defaultPriceIQD ?? "",
            lowStockThreshold: String(product.lowStockThreshold),
            notes: product.notes ?? "",
          }}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={locale === "ar" ? product.nameAr : product.nameEn}
        subtitle={product.code}
        actions={
          can("PRODUCTS_MANAGE") ? (
            <Button variant="ghost" onClick={() => setEditing(true)}>
              <Pencil size={16} /> {t("common.edit")}
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs text-muted">{t("products.category")}</p>
          <p className="mt-1 font-semibold">{t(`products.categories.${product.category}`)}</p>
        </Card>
        <Card>
          <p className="text-xs text-muted">
            {t("products.diameter")} / {t("products.length")}
          </p>
          <p className="mt-1 font-semibold">
            {product.diameterMm ? `Ø${product.diameterMm}` : "—"} ×{" "}
            {product.lengthMm ? `${product.lengthMm}mm` : "—"}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-muted">{t("products.inStock")}</p>
          <p className="mt-1">
            <Badge tone={product.stockOnHand <= product.lowStockThreshold ? "warning" : "success"}>
              {product.stockOnHand}
            </Badge>
          </p>
        </Card>
        <Card>
          <p className="text-xs text-muted">{t("products.defaultPriceUsd")}</p>
          <p className="mt-1 font-semibold">{formatMoney(product.defaultPriceUSD, "USD", locale)}</p>
        </Card>
        {product.defaultPriceIQD && (
          <Card>
            <p className="text-xs text-muted">{t("products.defaultPriceIqd")}</p>
            <p className="mt-1 font-semibold">{formatMoney(product.defaultPriceIQD, "IQD", locale)}</p>
          </Card>
        )}
        {!product.isActive && (
          <Card>
            <Badge tone="danger">{t("common.inactive")}</Badge>
          </Card>
        )}
      </div>

      {product.notes && (
        <Card className="mt-4">
          <p className="text-xs text-muted">{t("common.notes")}</p>
          <p className="mt-1 text-sm">{product.notes}</p>
        </Card>
      )}

      <h2 className="mb-3 mt-6 text-sm font-bold">{t("products.lots")}</h2>
      {product.stockLots.length === 0 ? (
        <Card>
          <p className="py-4 text-center text-sm text-muted">{t("common.noResults")}</p>
        </Card>
      ) : (
        <Card className="overflow-hidden !p-0">
          <div className="table-scroll">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-muted">
                <tr>
                  <th className="px-4 py-3 text-start">{t("products.lotNumber")}</th>
                  <th className="px-4 py-3 text-start">{t("stockIn.supplier")}</th>
                  <th className="px-4 py-3 text-end">{t("products.remaining")}</th>
                  <th className="px-4 py-3 text-end">{t("stockIn.unitCostUsd")}</th>
                  <th className="px-4 py-3 text-end">{t("products.receivedDate")}</th>
                  <th className="px-4 py-3 text-end">{t("products.expiryDate")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {product.stockLots.map((lot) => (
                  <tr key={lot.id}>
                    <td className="px-4 py-3 font-mono text-xs">{lot.lotNumber}</td>
                    <td className="px-4 py-3 text-muted">{lot.supplier ?? "—"}</td>
                    <td className="px-4 py-3 text-end font-semibold">{lot.quantityRemaining}</td>
                    <td className="px-4 py-3 text-end">
                      {lot.unitCostUSD ? formatMoney(lot.unitCostUSD, "USD", locale) : "—"}
                    </td>
                    <td className="px-4 py-3 text-end text-xs text-muted">
                      {new Date(lot.receivedDate).toLocaleDateString("en-GB")}
                    </td>
                    <td className="px-4 py-3 text-end text-xs text-muted">
                      {lot.expiryDate ? new Date(lot.expiryDate).toLocaleDateString("en-GB") : "—"}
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
