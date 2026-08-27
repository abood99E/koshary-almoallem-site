"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LabelList,
} from "recharts";
import { useI18n } from "@/components/i18n-provider";
import { PageHeader } from "@/components/page-header";
import { Card, Button, EmptyState } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { apiFetch } from "@/lib/api-client";

interface SummaryData {
  totalUnits: number;
  totalValueUSD: number;
  stockValuation: Array<{ category: string; units: number; valueUSD: number }>;
  monthlyMovement: Array<{ month: string; in: number; out: number }>;
  topDebtors: Array<{
    id: string;
    fullName: string;
    clinicName: string | null;
    balanceUSD: string;
    balanceIQD: string;
  }>;
}

const CHART_BLUE = "#2a78d6";
const CHART_GREEN = "#1baf7a";
const CHART_ORANGE = "#eb6834";
const GRID = "#e4e7ec";
const AXIS_TEXT = "#667085";

export function ReportsView() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<SummaryData | null>(null);

  useEffect(() => {
    apiFetch<SummaryData>("/api/reports/summary", { method: "GET" }).then(setData);
  }, []);

  if (!data) {
    return <p className="py-10 text-center text-sm text-muted">{t("common.loading")}</p>;
  }

  const valuationChartData = data.stockValuation
    .filter((c) => c.valueUSD > 0)
    .sort((a, b) => b.valueUSD - a.valueUSD)
    .map((c) => ({ category: t(`products.categories.${c.category}`), value: Math.round(c.valueUSD) }));

  return (
    <div>
      <PageHeader
        title={t("reports.title")}
        actions={
          <a href="/api/reports/export?type=stock-valuation">
            <Button variant="ghost">
              <Download size={16} /> CSV
            </Button>
          </a>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-xs text-muted">{t("dashboard.totalUnits")}</p>
          <p className="mt-1 text-xl font-bold">{data.totalUnits.toLocaleString("en-US")}</p>
        </Card>
        <Card>
          <p className="text-xs text-muted">{t("dashboard.stockValueUsd")}</p>
          <p className="mt-1 text-xl font-bold">{formatMoney(data.totalValueUSD, "USD", locale)}</p>
        </Card>
      </div>

      <Card className="mt-5">
        <h2 className="mb-3 text-sm font-bold">{t("reports.stockValuation")}</h2>
        {valuationChartData.length === 0 ? (
          <EmptyState text={t("common.noResults")} />
        ) : (
          <div style={{ width: "100%", height: Math.max(220, valuationChartData.length * 40) }}>
            <ResponsiveContainer>
              <BarChart data={valuationChartData} layout="vertical" margin={{ left: 8, right: 24 }}>
                <CartesianGrid horizontal={false} stroke={GRID} />
                <XAxis type="number" tick={{ fill: AXIS_TEXT, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={150}
                  tick={{ fill: AXIS_TEXT, fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: GRID }}
                />
                <Tooltip formatter={(v) => formatMoney(Number(v ?? 0), "USD", locale)} />
                <Bar dataKey="value" fill={CHART_BLUE} radius={[0, 4, 4, 0]} maxBarSize={22}>
                  <LabelList
                    dataKey="value"
                    position="right"
                    formatter={(v: React.ReactNode) => formatMoney(Number(v ?? 0), "USD", locale)}
                    style={{ fill: "#101828", fontSize: 11 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <Card className="mt-5">
        <h2 className="mb-3 text-sm font-bold">{t("reports.monthlyMovement")}</h2>
        {data.monthlyMovement.length === 0 ? (
          <EmptyState text={t("common.noResults")} />
        ) : (
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={data.monthlyMovement} margin={{ top: 8 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="month" tick={{ fill: AXIS_TEXT, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} />
                <YAxis tick={{ fill: AXIS_TEXT, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} />
                <Tooltip />
                <Legend
                  formatter={(value) => (value === "in" ? t("reports.movementIn") : t("reports.movementOut"))}
                />
                <Bar dataKey="in" name="in" fill={CHART_GREEN} radius={[4, 4, 0, 0]} maxBarSize={26} />
                <Bar dataKey="out" name="out" fill={CHART_ORANGE} radius={[4, 4, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <Card className="mt-5">
        <h2 className="mb-3 text-sm font-bold">{t("reports.topDebtors")}</h2>
        {data.topDebtors.length === 0 ? (
          <EmptyState text={t("common.noResults")} />
        ) : (
          <div className="table-scroll">
            <table className="w-full text-sm">
              <thead className="text-xs font-semibold text-muted">
                <tr>
                  <th className="py-2 text-start">{t("doctors.doctor")}</th>
                  <th className="py-2 text-end">{t("doctors.balanceUsd")}</th>
                  <th className="py-2 text-end">{t("doctors.balanceIqd")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.topDebtors.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2">
                      <Link href={`/doctors/${d.id}`} className="font-medium text-brand-navy hover:underline">
                        {d.fullName}
                      </Link>
                      {d.clinicName && <span className="text-xs text-muted"> — {d.clinicName}</span>}
                    </td>
                    <td className="py-2 text-end">{formatMoney(d.balanceUSD, "USD", locale)}</td>
                    <td className="py-2 text-end">{formatMoney(d.balanceIQD, "IQD", locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
