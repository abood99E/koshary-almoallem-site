import { cookies } from "next/headers";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { DEFAULT_LOCALE, LOCALE_COOKIE, dictionaries, isLocale, translate } from "@/lib/i18n";
import { formatMoney, toNumber } from "@/lib/money";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import {
  Package,
  AlertTriangle,
  Stethoscope,
  ArrowDownToLine,
  ArrowUpFromLine,
} from "lucide-react";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;
  const dict = dictionaries[locale];
  const t = (key: string) => translate(dict, key);

  const user = await getCurrentUser();

  const [productCount, doctorCount, lots, lowStockProducts, debtDoctors, recentMovements] =
    await Promise.all([
      prisma.product.count({ where: { isActive: true } }),
      prisma.doctor.count({ where: { isActive: true } }),
      prisma.stockLot.findMany({
        where: { quantityRemaining: { gt: 0 } },
        select: { quantityRemaining: true, unitCostUSD: true, productId: true },
      }),
      prisma.product.findMany({
        where: { isActive: true },
        select: { id: true, code: true, nameAr: true, nameEn: true, lowStockThreshold: true, stockLots: { select: { quantityRemaining: true } } },
      }),
      prisma.doctor.findMany({
        where: { OR: [{ balanceUSD: { gt: 0 } }, { balanceIQD: { gt: 0 } }] },
        orderBy: { balanceUSD: "desc" },
        take: 5,
        select: { id: true, fullName: true, clinicName: true, balanceUSD: true, balanceIQD: true },
      }),
      prisma.stockMovement.findMany({
        orderBy: { occurredAt: "desc" },
        take: 8,
        include: { product: { select: { code: true, nameAr: true, nameEn: true } } },
      }),
    ]);

  const totalUnits = lots.reduce((sum, l) => sum + l.quantityRemaining, 0);
  const stockValueUsd = lots.reduce(
    (sum, l) => sum + l.quantityRemaining * toNumber(l.unitCostUSD),
    0
  );

  const lowStock = lowStockProducts
    .map((p) => ({
      ...p,
      remaining: p.stockLots.reduce((s, l) => s + l.quantityRemaining, 0),
    }))
    .filter((p) => p.remaining <= p.lowStockThreshold)
    .slice(0, 8);

  return (
    <div>
      <h1 className="mb-1 text-xl font-bold sm:text-2xl">
        {t("dashboard.welcome")}
        {user ? `, ${user.name}` : ""}
      </h1>
      <p className="mb-6 text-sm text-muted">{t("dashboard.title")}</p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          icon={Package}
          label={t("dashboard.totalProducts")}
          value={String(productCount)}
          color="navy"
        />
        <StatCard
          icon={Package}
          label={t("dashboard.totalUnits")}
          value={totalUnits.toLocaleString(locale === "ar" ? "en-US" : "en-US")}
          color="navy"
        />
        <StatCard
          icon={Package}
          label={t("dashboard.stockValueUsd")}
          value={formatMoney(stockValueUsd, "USD", locale)}
          color="green"
        />
        <StatCard
          icon={Stethoscope}
          label={t("dashboard.totalDoctors")}
          value={String(doctorCount)}
          color="navy"
        />
        <StatCard
          icon={AlertTriangle}
          label={t("dashboard.lowStockAlerts")}
          value={String(lowStock.length)}
          color={lowStock.length > 0 ? "warning" : "green"}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title={t("dashboard.lowStockAlerts")}>
          {lowStock.length === 0 ? (
            <EmptyState text={t("common.noResults")} />
          ) : (
            <ul className="divide-y divide-border">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium">{locale === "ar" ? p.nameAr : p.nameEn}</p>
                    <p className="text-xs text-muted">{p.code}</p>
                  </div>
                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-brand-red">
                    {p.remaining}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={t("dashboard.doctorsWithDebt")}>
          {debtDoctors.length === 0 ? (
            <EmptyState text={t("common.noResults")} />
          ) : (
            <ul className="divide-y divide-border">
              {debtDoctors.map((d) => (
                <li key={d.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium">{d.fullName}</p>
                    {d.clinicName && <p className="text-xs text-muted">{d.clinicName}</p>}
                  </div>
                  <div className="text-end text-xs">
                    {toNumber(d.balanceUSD) > 0 && (
                      <p className="font-semibold text-brand-red">
                        {formatMoney(d.balanceUSD, "USD", locale)}
                      </p>
                    )}
                    {toNumber(d.balanceIQD) > 0 && (
                      <p className="font-semibold text-brand-red">
                        {formatMoney(d.balanceIQD, "IQD", locale)}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title={t("dashboard.recentMovements")} className="mt-5">
        {recentMovements.length === 0 ? (
          <EmptyState text={t("common.noResults")} />
        ) : (
          <div className="table-scroll">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border">
                {recentMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap py-2.5 ps-1 pe-3">
                      {m.type === "STOCK_IN" || m.type === "ADJUSTMENT_ADD" || m.type === "RETURN_IN" ? (
                        <ArrowDownToLine size={16} className="text-success" />
                      ) : (
                        <ArrowUpFromLine size={16} className="text-brand-red" />
                      )}
                    </td>
                    <td className="py-2.5 pe-3">
                      <p className="font-medium">
                        {locale === "ar" ? m.product.nameAr : m.product.nameEn}
                      </p>
                      <p className="text-xs text-muted">{m.product.code}</p>
                    </td>
                    <td className="whitespace-nowrap py-2.5 pe-3 text-end font-semibold">
                      {m.quantity}
                    </td>
                    <td className="whitespace-nowrap py-2.5 text-end text-xs text-muted">
                      {new Date(m.occurredAt).toLocaleDateString(locale === "ar" ? "en-GB" : "en-US")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {user && (can(user, "STOCK_IN") || can(user, "STOCK_OUT")) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {can(user, "STOCK_IN") && (
            <Link
              href="/stock-in"
              className="flex items-center gap-2 rounded-lg bg-brand-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-navy-light"
            >
              <ArrowDownToLine size={16} /> {t("nav.stockIn")}
            </Link>
          )}
          {can(user, "STOCK_OUT") && (
            <Link
              href="/stock-out"
              className="flex items-center gap-2 rounded-lg bg-brand-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
            >
              <ArrowUpFromLine size={16} /> {t("nav.stockOut")}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: typeof Package;
  label: string;
  value: string;
  color: "navy" | "green" | "warning";
}) {
  const colorMap = {
    navy: "bg-brand-navy/10 text-brand-navy",
    green: "bg-brand-green-light text-brand-green",
    warning: "bg-amber-50 text-warning",
  } as const;
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className={`mb-3 inline-flex rounded-lg p-2 ${colorMap[color]}`}>
        <Icon size={18} />
      </div>
      <p className="text-lg font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

function Card({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-border bg-surface p-4 ${className ?? ""}`}>
      <h2 className="mb-3 text-sm font-bold text-foreground">{title}</h2>
      {children}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-muted">{text}</p>;
}
