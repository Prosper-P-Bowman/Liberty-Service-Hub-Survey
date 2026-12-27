import { es } from "./es";
import { fr } from "./fr";

export const LOCALES = [
  { code: "en", label: "English", short: "EN" },
  { code: "es", label: "Español", short: "ES" },
  { code: "fr", label: "Français", short: "FR" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "lang";

export const DICTIONARIES: Record<Locale, Record<string, string>> = { en: {}, es, fr };

export function isLocale(v: unknown): v is Locale {
  return LOCALES.some((l) => l.code === v);
}

export type Translate = (text: string, vars?: Record<string, string | number>) => string;

export function makeT(locale: Locale): Translate {
  const dict = DICTIONARIES[locale];
  return (text, vars) => {
    const out = dict[text] ?? text;
    return vars ? out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : out;
  };
}

export function pickPlural(t: Translate, one: string, other: string, n: number) {
  return t(n === 1 ? one : other, { n });
}

export const BCP47: Record<Locale, string> = { en: "en-US", es: "es-ES", fr: "fr-FR" };
