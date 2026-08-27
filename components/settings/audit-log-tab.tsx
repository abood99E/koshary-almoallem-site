"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { Card, EmptyState } from "@/components/ui";
import { apiFetch } from "@/lib/api-client";

interface LogRow {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  ip: string | null;
  createdAt: string;
  user: { name: string; username: string } | null;
}

export function AuditLogTab() {
  const { t, locale } = useI18n();
  const [items, setItems] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ items: LogRow[] }>("/api/audit-log", { method: "GET" })
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="py-10 text-center text-sm text-muted">{t("common.loading")}</p>;
  if (items.length === 0) return <EmptyState text={t("common.noResults")} />;

  return (
    <Card className="overflow-hidden !p-0">
      <div className="table-scroll">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs font-semibold text-muted">
            <tr>
              <th className="px-4 py-3 text-start">{t("common.date")}</th>
              <th className="px-4 py-3 text-start">{locale === "ar" ? "المستخدم" : "User"}</th>
              <th className="px-4 py-3 text-start">{locale === "ar" ? "الإجراء" : "Action"}</th>
              <th className="px-4 py-3 text-start">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((log) => (
              <tr key={log.id}>
                <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">
                  {new Date(log.createdAt).toLocaleString(locale === "ar" ? "en-GB" : "en-US")}
                </td>
                <td className="px-4 py-2.5">{log.user ? `${log.user.name} (@${log.user.username})` : "—"}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{log.action}</td>
                <td className="px-4 py-2.5 text-xs text-muted" dir="ltr">
                  {log.ip ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
