"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/components/nav-config";
import { useI18n } from "@/components/i18n-provider";
import { useSession } from "@/components/session-provider";
import { UmmaLogo } from "@/components/logos";

export function Sidebar() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { can } = useSession();

  const items = NAV_ITEMS.filter((item) => !item.permission || can(item.permission));

  return (
    <aside className="no-print hidden md:flex md:w-64 md:flex-col md:border-e md:border-border md:bg-surface">
      <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
        <UmmaLogo size={34} />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-brand-navy">{t("common.appName")}</p>
          <p className="truncate text-[11px] text-muted">Mono Implant Iraq</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-brand-navy text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-foreground"
              }`}
            >
              <Icon size={18} className={active ? "text-white" : "text-slate-400"} />
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
