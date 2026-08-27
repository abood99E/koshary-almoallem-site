import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, dictionaries, isLocale, translate, type Locale } from "@/lib/i18n";

/** Resolve the current locale + a `t()` translator for use inside Server
 * Components (which cannot use the client `useI18n()` hook). */
export async function getServerI18n(): Promise<{ locale: Locale; t: (key: string) => string }> {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;
  const dict = dictionaries[locale];
  return { locale, t: (key: string) => translate(dict, key) };
}
