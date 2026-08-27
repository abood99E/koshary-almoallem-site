import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";
import { LanguageSwitcher } from "@/components/language-switcher";
import { BrandLockup } from "@/components/logos";
import { DEFAULT_LOCALE, LOCALE_COOKIE, dictionaries, isLocale, translate } from "@/lib/i18n";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;
  const dict = dictionaries[locale];
  const t = (key: string) => translate(dict, key);

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-brand-navy to-[#16295a]">
      <header className="flex items-center justify-between px-5 py-4">
        <div />
        <LanguageSwitcher className="!border-white/20 !bg-white/10 !text-white hover:!bg-white/20" />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 pb-16">
        <div className="rounded-2xl bg-white/95 p-3 shadow-xl">
          <BrandLockup size={52} />
        </div>

        <div className="w-full max-w-sm rounded-2xl bg-white p-7 shadow-2xl">
          <div className="mb-6 text-center">
            <h1 className="text-lg font-bold text-brand-navy">{t("auth.loginTitle")}</h1>
            <p className="mt-1 text-sm text-muted">{t("auth.loginSubtitle")}</p>
          </div>
          <LoginForm />
        </div>

        <p className="text-center text-xs text-white/60">
          Umma Dental Bureau — Inventory &amp; Accounts System
        </p>
      </main>
    </div>
  );
}
