import { describe, expect, it } from "vitest";
import { collectKeys } from "./i18n-keys";
import { DICTIONARIES, makeT, pickPlural } from "../src/lib/i18n";

const keys = Array.from(collectKeys()).sort();

describe("i18n dictionaries", () => {
  it("finds the translatable strings", () => expect(keys.length).toBeGreaterThan(150));

  for (const locale of ["es", "fr"] as const) {
    it(`${locale} translates every string used in the app`, () => {
      expect(keys.filter((k) => !DICTIONARIES[locale][k])).toEqual([]);
    });

    it(`${locale} keeps interpolation placeholders`, () => {
      const bad = Object.entries(DICTIONARIES[locale]).filter(([k, v]) => {
        const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
        return ph(k) !== ph(v);
      });
      expect(bad).toEqual([]);
    });
  }

  it("interpolates and pluralises", () => {
    const t = makeT("es");
    expect(t("Hello {name}!", { name: "Ana" })).toBe("¡Hola, Ana!");
    expect(pickPlural(t, "{n} response", "{n} responses", 1)).toBe("1 respuesta");
    expect(pickPlural(t, "{n} response", "{n} responses", 3)).toBe("3 respuestas");
    expect(makeT("en")("Unknown {x}", { x: 1 })).toBe("Unknown 1");
  });
});
