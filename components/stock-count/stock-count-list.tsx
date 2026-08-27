"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { apiFetch } from "@/lib/api-client";

interface CountRow {
  id: string;
  title: string;
  status: "DRAFT" | "FINALIZED";
  month: number;
  year: number;
  startedAt: string;
  finalizedAt: string | null;
  _count: { items: number };
}

export function StockCountList() {
  const { t } = useI18n();
  const [items, setItems] = useState<CountRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ items: CountRow[] }>("/api/stock-count", { method: "GET" })
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        title={t("stockCount.title")}
        actions={
          <Link href="/stock-count/new">
            <Button>
              <Plus size={16} /> {t("stockCount.newCount")}
            </Button>
          </Link>
        }
      />

      {loading ? (
        <p className="py-10 text-center text-sm text-muted">{t("common.loading")}</p>
      ) : items.length === 0 ? (
        <EmptyState text={t("common.noResults")} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <Link key={c.id} href={`/stock-count/${c.id}`}>
              <Card className="h-full active:bg-slate-50">
                <div className="flex items-start justify-between">
                  <p className="font-semibold">{c.title}</p>
                  <Badge tone={c.status === "DRAFT" ? "warning" : "success"}>
                    {t(`stockCount.${c.status === "DRAFT" ? "draft" : "finalized"}`)}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {c.month}/{c.year} · {c._count.items} {t("products.title")}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
