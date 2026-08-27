"use client";

import { Languages } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  const other = locale === "ar" ? "en" : "ar";

  return (
    <button
      type="button"
      onClick={() => setLocale(other)}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-slate-50 transition-colors ${className ?? ""}`}
      title={t("common.language")}
    >
      <Languages size={16} className="text-muted" />
      {other === "ar" ? "العربية" : "English"}
    </button>
  );
}
