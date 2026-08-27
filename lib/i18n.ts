import ar from "@/messages/ar.json";
import en from "@/messages/en.json";

export const LOCALE_COOKIE = "udb_locale";
export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ar";

export const dictionaries = { ar, en } as const;

export type Dictionary = typeof ar;

export function isLocale(value: string | undefined): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

export function dirFor(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Resolve a dot-path (e.g. "products.categories.SMOOTH") against a
 * dictionary, falling back to the key itself if missing so the UI never
 * crashes or shows a blank string for an untranslated key. */
export function translate(dict: Dictionary, key: string): string {
  const parts = key.split(".");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let node: any = dict;
  for (const part of parts) {
    if (node && typeof node === "object" && part in node) {
      node = node[part];
    } else {
      return key;
    }
  }
  return typeof node === "string" ? node : key;
}
