"use client";

import { LanguageSwitcher } from "@/components/language-switcher";
import { UserMenu } from "@/components/user-menu";
import { MonoImplantLogo } from "@/components/logos";

export function DashboardHeader() {
  return (
    <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-border bg-surface/90 px-4 py-3 backdrop-blur md:px-6">
      <MonoImplantLogo size={22} className="hidden sm:block" />
      <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
        <LanguageSwitcher />
        <UserMenu />
      </div>
    </header>
  );
}
