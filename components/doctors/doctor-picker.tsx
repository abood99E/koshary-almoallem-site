"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronDown } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { apiFetch } from "@/lib/api-client";

export interface DoctorOption {
  id: string;
  fullName: string;
  clinicName: string | null;
  phone: string | null;
}

export function useDoctorDirectory() {
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = () => {
    setLoading(true);
    return apiFetch<{ items: DoctorOption[] }>("/api/doctors", { method: "GET" })
      .then((res) => setDoctors(res.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
  }, []);

  return { doctors, loading, reload };
}

export function DoctorPicker({
  doctors,
  value,
  onChange,
}: {
  doctors: DoctorOption[];
  value: DoctorOption | null;
  onChange: (d: DoctorOption) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return doctors.slice(0, 60);
    return doctors
      .filter(
        (d) =>
          d.fullName.toLowerCase().includes(q) ||
          d.clinicName?.toLowerCase().includes(q) ||
          d.phone?.includes(q)
      )
      .slice(0, 60);
  }, [doctors, query]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-lg border border-border bg-white px-3 py-2.5 text-sm"
      >
        {value ? (
          <span className="truncate text-start">
            {value.fullName}
            {value.clinicName && <span className="text-muted"> — {value.clinicName}</span>}
          </span>
        ) : (
          <span className="text-slate-400">{t("stockOut.selectDoctor")}</span>
        )}
        <ChevronDown size={16} className="shrink-0 text-slate-400" />
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-border bg-white shadow-lg">
          <div className="relative border-b border-border p-2">
            <Search size={15} className="absolute inset-y-0 my-auto ms-4 text-slate-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("common.search")}
              className="w-full rounded-md border border-border py-1.5 ps-8 pe-2 text-sm outline-none"
            />
          </div>
          <div className="max-h-64 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-muted">{t("common.noResults")}</p>
            ) : (
              filtered.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    onChange(d);
                    setOpen(false);
                    setQuery("");
                  }}
                  className="flex w-full flex-col items-start px-3 py-2 text-start text-sm hover:bg-slate-50"
                >
                  <span className="font-medium">{d.fullName}</span>
                  {d.clinicName && <span className="text-xs text-muted">{d.clinicName}</span>}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
