"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { useSession } from "@/components/session-provider";
import { PageHeader } from "@/components/page-header";
import { UsersTab } from "@/components/settings/users-tab";
import { CompanyTab } from "@/components/settings/company-tab";
import { ExchangeRateTab } from "@/components/settings/exchange-rate-tab";
import { AuditLogTab } from "@/components/settings/audit-log-tab";

type TabKey = "users" | "company" | "rate" | "audit";

export function SettingsView() {
  const { t } = useI18n();
  const { can } = useSession();

  const allTabs: { key: TabKey; label: string; visible: boolean }[] = [
    { key: "company", label: t("settings.companyInfo"), visible: can("SETTINGS_MANAGE") },
    { key: "rate", label: t("settings.exchangeRate"), visible: can("SETTINGS_MANAGE") },
    { key: "users", label: t("settings.users"), visible: can("USERS_MANAGE") },
    { key: "audit", label: t("settings.auditLog"), visible: can("AUDIT_LOG_VIEW") },
  ];
  const tabs = allTabs.filter((tb) => tb.visible);

  const [active, setActive] = useState<TabKey | undefined>(tabs[0]?.key);

  return (
    <div>
      <PageHeader title={t("settings.title")} />

      {tabs.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">{t("common.noResults")}</p>
      ) : (
        <>
          <div className="no-print mb-5 flex flex-wrap gap-2 border-b border-border">
            {tabs.map((tb) => (
              <button
                key={tb.key}
                onClick={() => setActive(tb.key)}
                className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  active === tb.key
                    ? "border-brand-navy text-brand-navy"
                    : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          {active === "company" && can("SETTINGS_MANAGE") && <CompanyTab />}
          {active === "rate" && can("SETTINGS_MANAGE") && <ExchangeRateTab />}
          {active === "users" && can("USERS_MANAGE") && <UsersTab />}
          {active === "audit" && can("AUDIT_LOG_VIEW") && <AuditLogTab />}
        </>
      )}
    </div>
  );
}
