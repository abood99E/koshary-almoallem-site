"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/components/nav-config";
import { useI18n } from "@/components/i18n-provider";
import { useSession } from "@/components/session-provider";

export function MobileNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { can } = useSession();

  const items = NAV_ITEMS.filter((item) => item.mobile && (!item.permission || can(item.permission)));

  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface/95 backdrop-blur md:hidden pb-[env(safe-area-inset-bottom)]">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.key}
            href={item.href}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
              active ? "text-brand-navy" : "text-slate-400"
            }`}
          >
            <Icon size={20} />
            {t(item.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
