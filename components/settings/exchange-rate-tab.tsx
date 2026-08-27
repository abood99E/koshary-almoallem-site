"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Button, Card, Input } from "@/components/ui";
import { apiFetch, ApiClientError } from "@/lib/api-client";

interface RateRow {
  id: string;
  rate: string;
  effectiveAt: string;
  setByUser: { name: string } | null;
}

export function ExchangeRateTab() {
  const { t, locale } = useI18n();
  const [history, setHistory] = useState<RateRow[]>([]);
  const [rate, setRate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function load() {
    apiFetch<{ items: RateRow[] }>("/api/settings/exchange-rate", { method: "GET" }).then((res) =>
      setHistory(res.items)
    );
  }

  useEffect(load, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(rate);
    if (!Number.isFinite(value) || value <= 0) return;
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/api/settings/exchange-rate", { json: { rate: value } });
      setRate("");
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl">
      <Card>
        <p className="mb-3 text-sm font-semibold">{t("settings.exchangeRate")}</p>
        <p className="mb-3 text-xl font-bold text-brand-navy">
          {history[0] ? Number(history[0].rate).toLocaleString("en-US") : "—"}{" "}
          <span className="text-sm font-normal text-muted">IQD / 1 USD</span>
        </p>
        <form onSubmit={onSubmit} className="flex items-end gap-2">
          <label className="flex-1">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">{t("settings.updateRate")}</span>
            <Input type="number" min="1" step="1" value={rate} onChange={(e) => setRate(e.target.value)} />
          </label>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 size={16} className="animate-spin" />}
            {t("common.save")}
          </Button>
        </form>
        {error && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}
      </Card>

      <h3 className="mb-2 mt-5 text-sm font-bold">{t("settings.rateHistory")}</h3>
      <Card className="overflow-hidden !p-0">
        <ul className="divide-y divide-border text-sm">
          {history.map((h) => (
            <li key={h.id} className="flex items-center justify-between px-4 py-2.5">
              <span className="font-medium">{Number(h.rate).toLocaleString("en-US")}</span>
              <span className="text-xs text-muted">
                {new Date(h.effectiveAt).toLocaleString(locale === "ar" ? "en-GB" : "en-US")}
                {h.setByUser && ` · ${h.setByUser.name}`}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
