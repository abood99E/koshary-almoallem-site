"use client";

import { useEffect, useState } from "react";
import { KeyRound, Loader2, Plus, X } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { useSession } from "@/components/session-provider";
import { Badge, Button, Card, Input, Select } from "@/components/ui";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { PERMISSIONS, PERMISSION_LABELS, ROLE_LABELS, type Permission } from "@/lib/permissions";
import type { Role } from "@prisma/client";

interface UserRow {
  id: string;
  name: string;
  username: string;
  role: Role;
  isActive: boolean;
  permissionOverrides: Record<string, boolean>;
  lastLoginAt: string | null;
}

const ROLES: Role[] = ["OWNER", "MANAGER", "WAREHOUSE", "SALES", "VIEWER"];

export function UsersTab() {
  const { t, locale } = useI18n();
  const { user: me } = useSession();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [tempPasswordInfo, setTempPasswordInfo] = useState<{ username: string; password: string } | null>(null);

  function load() {
    setLoading(true);
    return apiFetch<{ items: UserRow[] }>("/api/users", { method: "GET" })
      .then((res) => setUsers(res.items))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-bold">{t("settings.users")}</h2>
        <Button onClick={() => setAddOpen(true)}>
          <Plus size={16} /> {t("settings.addUser")}
        </Button>
      </div>

      {tempPasswordInfo && (
        <Card className="mb-4 border-brand-green bg-brand-green-light">
          <p className="text-sm font-semibold text-brand-green">
            {tempPasswordInfo.username}: <span className="font-mono">{tempPasswordInfo.password}</span>
          </p>
          <p className="mt-1 text-xs text-muted">
            {locale === "ar"
              ? "احفظ كلمة المرور الآن، لن تظهر مرة أخرى — سيُطلب من المستخدم تغييرها عند أول دخول."
              : "Save this password now, it will not be shown again — the user will be asked to change it on first login."}
          </p>
        </Card>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-muted">{t("common.loading")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {users.map((u) => (
            <Card key={u.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {u.name} <span className="text-xs font-normal text-muted">@{u.username}</span>
                  </p>
                  <p className="text-xs text-muted">{ROLE_LABELS[u.role][locale]}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={u.isActive ? "success" : "danger"}>
                    {t(u.isActive ? "common.active" : "common.inactive")}
                  </Badge>
                  <Button variant="ghost" onClick={() => setEditing(u)}>
                    {t("common.edit")}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {addOpen && (
        <AddUserModal
          onClose={() => setAddOpen(false)}
          onCreated={(username, password) => {
            setAddOpen(false);
            setTempPasswordInfo({ username, password });
            load();
          }}
        />
      )}

      {editing && (
        <EditUserModal
          user={editing}
          isSelf={editing.id === me.id}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
          onPasswordReset={(password) => setTempPasswordInfo({ username: editing.username, password })}
        />
      )}
    </div>
  );
}

function AddUserModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (username: string, password: string) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<Role>("VIEWER");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ item: { id: string; tempPassword: string } }>("/api/users", {
        json: { name, username, role },
      });
      onCreated(username, res.item.tempPassword);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title={t("settings.addUser")} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-3">
        <Field label={t("common.name")}>
          <Input required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t("auth.username")}>
          <Input required dir="ltr" value={username} onChange={(e) => setUsername(e.target.value)} />
        </Field>
        <Field label={t("settings.role")}>
          <Select className="w-full" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r].ar} / {ROLE_LABELS[r].en}
              </option>
            ))}
          </Select>
        </Field>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}
        <div className="flex gap-2 pt-1">
          <Button type="submit" disabled={loading} className="flex-1">
            {loading && <Loader2 size={16} className="animate-spin" />}
            {t("common.save")}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function EditUserModal({
  user,
  isSelf,
  onClose,
  onSaved,
  onPasswordReset,
}: {
  user: UserRow;
  isSelf: boolean;
  onClose: () => void;
  onSaved: () => void;
  onPasswordReset: (password: string) => void;
}) {
  const { t, locale } = useI18n();
  const [role, setRole] = useState<Role>(user.role);
  const [isActive, setIsActive] = useState(user.isActive);
  const [overrides, setOverrides] = useState<Record<string, boolean>>(user.permissionOverrides ?? {});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);

  function toggleOverride(perm: Permission) {
    setOverrides((prev) => {
      const next = { ...prev };
      if (next[perm] === true) delete next[perm];
      else next[perm] = true;
      return next;
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiFetch(`/api/users/${user.id}`, {
        method: "PATCH",
        json: { role, isActive, permissionOverrides: overrides },
      });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword() {
    setResetting(true);
    try {
      const res = await apiFetch<{ tempPassword: string }>(`/api/users/${user.id}/reset-password`, { json: {} });
      onPasswordReset(res.tempPassword);
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t("common.error"));
    } finally {
      setResetting(false);
    }
  }

  return (
    <Modal title={`${user.name} — @${user.username}`} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-3">
        <Field label={t("settings.role")}>
          <Select className="w-full" value={role} onChange={(e) => setRole(e.target.value as Role)} disabled={isSelf}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r].ar} / {ROLE_LABELS[r].en}
              </option>
            ))}
          </Select>
        </Field>

        {!isSelf && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            {t("common.active")}
          </label>
        )}

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">{t("settings.permissions")}</p>
          <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg border border-border p-2">
            {PERMISSIONS.map((perm) => (
              <label key={perm} className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={role === "OWNER" || overrides[perm] === true}
                  disabled={role === "OWNER"}
                  onChange={() => toggleOverride(perm)}
                />
                {PERMISSION_LABELS[perm][locale]}
              </label>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-muted">
            {locale === "ar"
              ? "الصلاحيات أعلاه إضافية فوق صلاحيات الدور الافتراضية."
              : "These are additive on top of the role's default permissions."}
          </p>
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-brand-red">{error}</p>}

        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 size={16} className="animate-spin" />}
            {t("common.save")}
          </Button>
          <Button type="button" variant="ghost" onClick={resetPassword} disabled={resetting}>
            <KeyRound size={16} /> {t("settings.resetPassword")}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-foreground">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}
