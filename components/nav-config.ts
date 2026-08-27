import type { Permission } from "@/lib/permissions";
import {
  LayoutDashboard,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  Stethoscope,
  Receipt,
  ClipboardList,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  key: string;
  href: string;
  labelKey: string;
  icon: LucideIcon;
  permission?: Permission;
  /** Shown in the compact mobile bottom bar too. */
  mobile?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard, mobile: true },
  { key: "products", href: "/products", labelKey: "nav.products", icon: Package, permission: "PRODUCTS_VIEW", mobile: true },
  { key: "stockIn", href: "/stock-in", labelKey: "nav.stockIn", icon: ArrowDownToLine, permission: "STOCK_IN" },
  { key: "stockOut", href: "/stock-out", labelKey: "nav.stockOut", icon: ArrowUpFromLine, permission: "STOCK_OUT", mobile: true },
  { key: "doctors", href: "/doctors", labelKey: "nav.doctors", icon: Stethoscope, permission: "DOCTORS_VIEW", mobile: true },
  { key: "invoices", href: "/invoices", labelKey: "nav.invoices", icon: Receipt, permission: "INVOICES_VIEW" },
  { key: "stockCount", href: "/stock-count", labelKey: "nav.stockCount", icon: ClipboardList, permission: "STOCK_COUNT_MANAGE" },
  { key: "reports", href: "/reports", labelKey: "nav.reports", icon: BarChart3, permission: "REPORTS_VIEW" },
  { key: "settings", href: "/settings", labelKey: "nav.settings", icon: Settings, mobile: true },
];
