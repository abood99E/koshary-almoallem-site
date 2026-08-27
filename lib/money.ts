import type { Currency } from "@prisma/client";

/** Format a numeric/Decimal-like value as money for the given currency & locale. */
export function formatMoney(
  value: number | string | { toString(): string },
  currency: Currency,
  locale: "ar" | "en" = "ar"
): string {
  const n = typeof value === "number" ? value : Number(value.toString());
  const safe = Number.isFinite(n) ? n : 0;

  if (currency === "USD") {
    return new Intl.NumberFormat(locale === "ar" ? "en-US" : "en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe);
  }

  // IQD is conventionally shown without decimals in everyday use.
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
  return locale === "ar" ? `${formatted} د.ع` : `IQD ${formatted}`;
}

export function usdToIqd(usd: number, rate: number): number {
  return Math.round(usd * rate);
}

export function iqdToUsd(iqd: number, rate: number): number {
  if (!rate) return 0;
  return Math.round((iqd / rate) * 100) / 100;
}

export function toNumber(value: unknown): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return value;
  const n = Number((value as { toString(): string }).toString());
  return Number.isFinite(n) ? n : 0;
}
