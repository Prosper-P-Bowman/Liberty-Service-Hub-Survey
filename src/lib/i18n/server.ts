import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, makeT, pickPlural, type Locale } from "./index";

export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

export async function getT() {
  const locale = await getLocale();
  const t = makeT(locale);
  return { locale, t, tn: (one: string, other: string, n: number) => pickPlural(t, one, other, n) };
}

export async function titleFor(text: string) {
  return { title: `${(await getT()).t(text)} | Liberty Service Hub Survey` };
}
