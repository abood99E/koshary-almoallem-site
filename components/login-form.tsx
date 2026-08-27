"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, User } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { apiFetch, ApiClientError } from "@/lib/api-client";

export function LoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await apiFetch<{ ok: boolean; mustChangePassword: boolean }>(
        "/api/auth/login",
        { json: { username, password } }
      );
      router.push(result.mustChangePassword ? "/change-password" : "/dashboard");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 429) setError(t("auth.accountLocked"));
        else setError(t("auth.invalidCredentials"));
      } else {
        setError(t("common.error"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          {t("auth.username")}
        </label>
        <div className="relative">
          <User size={18} className="absolute inset-y-0 my-auto ms-3 text-slate-400" />
          <input
            type="text"
            required
            autoFocus
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-lg border border-border bg-white py-2.5 ps-10 pe-3 text-sm outline-none ring-brand-navy/20 focus:border-brand-navy focus:ring-4"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          {t("auth.password")}
        </label>
        <div className="relative">
          <Lock size={18} className="absolute inset-y-0 my-auto ms-3 text-slate-400" />
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-border bg-white py-2.5 ps-10 pe-3 text-sm outline-none ring-brand-navy/20 focus:border-brand-navy focus:ring-4"
          />
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-navy py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-navy-light disabled:opacity-60"
      >
        {loading && <Loader2 size={16} className="animate-spin" />}
        {t("auth.loginButton")}
      </button>
    </form>
  );
}
