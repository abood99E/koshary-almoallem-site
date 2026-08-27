"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { apiFetch, ApiClientError } from "@/lib/api-client";

export function ChangePasswordForm({ redirectTo = "/dashboard" }: { redirectTo?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError(t("auth.passwordsDontMatch"));
      return;
    }
    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError(t("auth.weakPassword"));
      return;
    }

    setLoading(true);
    try {
      await apiFetch("/api/auth/change-password", {
        json: { currentPassword, newPassword, confirmPassword },
      });
      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.message === "weakPassword") {
        setError(t("auth.weakPassword"));
      } else if (err instanceof ApiClientError && err.message === "invalidCredentials") {
        setError(t("auth.invalidCredentials"));
      } else {
        setError(t("common.error"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4">
      <Field label={t("auth.currentPassword")} value={currentPassword} onChange={setCurrentPassword} />
      <Field label={t("auth.newPassword")} value={newPassword} onChange={setNewPassword} />
      <Field label={t("auth.confirmPassword")} value={confirmPassword} onChange={setConfirmPassword} />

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
        {t("auth.changePassword")}
      </button>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <input
        type="password"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm outline-none ring-brand-navy/20 focus:border-brand-navy focus:ring-4"
      />
    </div>
  );
}
