"use client";

import { createContext, useContext, useMemo } from "react";
import { makeT, pickPlural, type Locale, type Translate } from "@/lib/i18n";

type Ctx = { locale: Locale; t: Translate; tn: (one: string, other: string, n: number) => string };
const I18nContext = createContext<Ctx>({ locale: "en", t: makeT("en"), tn: (o, p, n) => pickPlural(makeT("en"), o, p, n) });

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const value = useMemo(() => {
    const t = makeT(locale);
    return { locale, t, tn: (one: string, other: string, n: number) => pickPlural(t, one, other, n) };
  }, [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
export const useT = () => useContext(I18nContext).t;
