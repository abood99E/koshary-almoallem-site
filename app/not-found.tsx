import Link from "next/link";
import { BrandLockup } from "@/components/logos";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 text-center">
      <BrandLockup size={40} />
      <div>
        <p className="text-5xl font-bold text-brand-navy">404</p>
        <p className="mt-2 text-sm text-muted">
          الصفحة غير موجودة — Page not found
        </p>
      </div>
      <Link
        href="/dashboard"
        className="rounded-lg bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-navy-light"
      >
        الرئيسية — Dashboard
      </Link>
    </div>
  );
}
