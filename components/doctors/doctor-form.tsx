"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Input, Textarea, Button } from "@/components/ui";
import { apiFetch, ApiClientError } from "@/lib/api-client";

export interface DoctorFormValues {
  fullName: string;
  clinicName: string;
  phone: string;
  secondaryPhone: string;
  email: string;
  address: string;
  city: string;
  notes: string;
}

const empty: DoctorFormValues = {
  fullName: "",
  clinicName: "",
  phone: "",
  secondaryPhone: "",
  email: "",
  address: "",
  city: "",
  notes: "",
};

export function DoctorForm({
  doctorId,
  initial,
  onSaved,
}: {
  doctorId?: string;
  initial?: Partial<DoctorFormValues>;
  onSaved?: (id: string) => void;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [values, setValues] = useState<DoctorFormValues>({ ...empty, ...initial });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof DoctorFormValues>(key: K, v: DoctorFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const payload = {
      fullName: values.fullName.trim(),
      clinicName: values.clinicName.trim() || null,
      phone: values.phone.trim() || null,
      secondaryPhone: values.secondaryPhone.trim() || null,
      email: values.email.trim() || null,
      address: values.address.trim() || null,
      city: values.city.trim() || null,
      notes: values.notes.trim() || null,
    };

    try {
      if (doctorId) {
        await apiFetch(`/api/doctors/${doctorId}`, { method: "PATCH", json: payload });
        onSaved?.(doctorId);
        router.push(`/doctors/${doctorId}`);
      } else {
        const res = await apiFetch<{ item: { id: string } }>("/api/doctors", { json: payload });
        onSaved?.(res.item.id);
        router.push(`/doctors/${res.item.id}`);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("doctors.doctor")}>
          <Input required value={values.fullName} onChange={(e) => set("fullName", e.target.value)} />
        </Field>
        <Field label={t("doctors.clinicName")}>
          <Input value={values.clinicName} onChange={(e) => set("clinicName", e.target.value)} />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("common.phone")}>
          <Input value={values.phone} onChange={(e) => set("phone", e.target.value)} dir="ltr" />
        </Field>
        <Field label={`${t("common.phone")} 2 (${t("common.optional")})`}>
          <Input value={values.secondaryPhone} onChange={(e) => set("secondaryPhone", e.target.value)} dir="ltr" />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("common.email")}>
          <Input type="email" value={values.email} onChange={(e) => set("email", e.target.value)} dir="ltr" />
        </Field>
        <Field label={t("common.address")}>
          <Input value={values.city} onChange={(e) => set("city", e.target.value)} />
        </Field>
      </div>

      <Field label={t("common.address")}>
        <Input value={values.address} onChange={(e) => set("address", e.target.value)} />
      </Field>

      <Field label={t("common.notes")}>
        <Textarea rows={3} value={values.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}

      <div className="flex gap-2">
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 size={16} className="animate-spin" />}
          {t("common.save")}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
