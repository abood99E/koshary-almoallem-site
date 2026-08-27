import type { Role } from "@prisma/client";

/**
 * Every granular permission the system understands. Roles map to a default
 * set of these; individual users can additionally be granted or denied
 * specific permissions on top of their role (see `permissionOverrides` on
 * the User model) without needing a brand new role.
 */
export const PERMISSIONS = [
  "PRODUCTS_VIEW",
  "PRODUCTS_MANAGE",
  "STOCK_IN",
  "STOCK_OUT",
  "STOCK_COUNT_MANAGE",
  "DOCTORS_VIEW",
  "DOCTORS_MANAGE",
  "INVOICES_VIEW",
  "INVOICES_MANAGE",
  "PAYMENTS_MANAGE",
  "REPORTS_VIEW",
  "USERS_MANAGE",
  "SETTINGS_MANAGE",
  "AUDIT_LOG_VIEW",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_DEFAULT_PERMISSIONS: Record<Role, Permission[]> = {
  OWNER: [...PERMISSIONS],
  MANAGER: [
    "PRODUCTS_VIEW",
    "PRODUCTS_MANAGE",
    "STOCK_IN",
    "STOCK_OUT",
    "STOCK_COUNT_MANAGE",
    "DOCTORS_VIEW",
    "DOCTORS_MANAGE",
    "INVOICES_VIEW",
    "INVOICES_MANAGE",
    "PAYMENTS_MANAGE",
    "REPORTS_VIEW",
    "AUDIT_LOG_VIEW",
  ],
  WAREHOUSE: [
    "PRODUCTS_VIEW",
    "PRODUCTS_MANAGE",
    "STOCK_IN",
    "STOCK_OUT",
    "STOCK_COUNT_MANAGE",
    "DOCTORS_VIEW",
    "REPORTS_VIEW",
  ],
  SALES: [
    "PRODUCTS_VIEW",
    "STOCK_OUT",
    "DOCTORS_VIEW",
    "DOCTORS_MANAGE",
    "INVOICES_VIEW",
    "INVOICES_MANAGE",
    "PAYMENTS_MANAGE",
    "REPORTS_VIEW",
  ],
  VIEWER: [
    "PRODUCTS_VIEW",
    "DOCTORS_VIEW",
    "INVOICES_VIEW",
    "REPORTS_VIEW",
  ],
};

export type PermissionOverrides = Partial<Record<Permission, boolean>>;

export interface PermissionSubject {
  role: Role;
  permissionOverrides?: unknown;
  isActive?: boolean;
}

function parseOverrides(raw: unknown): PermissionOverrides {
  if (!raw || typeof raw !== "object") return {};
  return raw as PermissionOverrides;
}

/** Resolve the final, effective set of permissions for a user. */
export function getEffectivePermissions(user: PermissionSubject): Set<Permission> {
  if (user.isActive === false) return new Set();
  const base = new Set(ROLE_DEFAULT_PERMISSIONS[user.role] ?? []);
  const overrides = parseOverrides(user.permissionOverrides);
  for (const key of PERMISSIONS) {
    const override = overrides[key];
    if (override === true) base.add(key);
    if (override === false) base.delete(key);
  }
  return base;
}

export function can(user: PermissionSubject, permission: Permission): boolean {
  // OWNER always has every permission, regardless of overrides — this
  // guarantees there is always at least one account that cannot be locked
  // out of the system by a misconfiguration.
  if (user.role === "OWNER" && user.isActive !== false) return true;
  return getEffectivePermissions(user).has(permission);
}

export const PERMISSION_LABELS: Record<Permission, { ar: string; en: string }> = {
  PRODUCTS_VIEW: { ar: "عرض الكتالوج", en: "View catalogue" },
  PRODUCTS_MANAGE: { ar: "إدارة المنتجات", en: "Manage products" },
  STOCK_IN: { ar: "إدخال بضاعة للمخزن", en: "Receive stock (in)" },
  STOCK_OUT: { ar: "إخراج/بيع من المخزن", en: "Dispense stock (out)" },
  STOCK_COUNT_MANAGE: { ar: "الجرد الشهري", en: "Physical inventory counts" },
  DOCTORS_VIEW: { ar: "عرض الأطباء", en: "View doctors" },
  DOCTORS_MANAGE: { ar: "إدارة الأطباء", en: "Manage doctors" },
  INVOICES_VIEW: { ar: "عرض الفواتير", en: "View invoices" },
  INVOICES_MANAGE: { ar: "إدارة الفواتير", en: "Manage invoices" },
  PAYMENTS_MANAGE: { ar: "تسجيل الدفعات", en: "Record payments" },
  REPORTS_VIEW: { ar: "عرض التقارير", en: "View reports" },
  USERS_MANAGE: { ar: "إدارة المستخدمين والصلاحيات", en: "Manage users & permissions" },
  SETTINGS_MANAGE: { ar: "إعدادات النظام", en: "System settings" },
  AUDIT_LOG_VIEW: { ar: "سجل العمليات (الأمان)", en: "Audit log (security)" },
};

export const ROLE_LABELS: Record<Role, { ar: string; en: string }> = {
  OWNER: { ar: "المالك (صلاحيات كاملة)", en: "Owner (full access)" },
  MANAGER: { ar: "مدير", en: "Manager" },
  WAREHOUSE: { ar: "مسؤول مخزن", en: "Warehouse staff" },
  SALES: { ar: "مبيعات وحسابات", en: "Sales & accounts" },
  VIEWER: { ar: "اطلاع فقط", en: "Viewer" },
};
