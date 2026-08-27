import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ChangePasswordForm } from "@/components/change-password-form";
import { BrandLockup } from "@/components/logos";

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4">
      <BrandLockup size={40} />
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-7 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-lg font-bold text-brand-navy">تحديث كلمة المرور / Update password</h1>
          <p className="mt-1 text-sm text-muted">
            يجب تعيين كلمة مرور جديدة للمتابعة — You must set a new password to continue
          </p>
        </div>
        <ChangePasswordForm />
      </div>
    </div>
  );
}
