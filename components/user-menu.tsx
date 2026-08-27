"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDown, KeyRound, LogOut, UserCircle } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { useSession } from "@/components/session-provider";
import { ROLE_LABELS } from "@/lib/permissions";
import { apiFetch } from "@/lib/api-client";

export function UserMenu() {
  const { t, locale } = useI18n();
  const { user } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function logout() {
    await apiFetch("/api/auth/logout", { json: {} });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-100"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-navy text-xs font-bold text-white">
          {user.name.slice(0, 1)}
        </span>
        <span className="hidden text-start sm:block">
          <span className="block font-medium leading-tight text-foreground">{user.name}</span>
          <span className="block text-[11px] leading-tight text-muted">
            {ROLE_LABELS[user.role][locale]}
          </span>
        </span>
        <ChevronDown size={16} className="text-muted" />
      </button>

      {open && (
        <div className="absolute end-0 z-40 mt-2 w-52 overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
          <div className="border-b border-border px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <UserCircle size={16} /> {user.username}
            </p>
          </div>
          <Link
            href="/change-password"
            className="flex items-center gap-2 px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
            onClick={() => setOpen(false)}
          >
            <KeyRound size={16} /> {t("auth.changePassword")}
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-start text-sm text-brand-red hover:bg-red-50"
          >
            <LogOut size={16} /> {t("auth.logout")}
          </button>
        </div>
      )}
    </div>
  );
}
