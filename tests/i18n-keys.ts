import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(p) ? [p] : [];
  });
}

const STR = String.raw`"((?:[^"\\]|\\.)*)"`;
const unescape = (s: string) => s.replace(/\\(["\\])/g, "$1");

/** Every literal English string that is routed through the dictionary. */
export function collectKeys(root = join(process.cwd(), "src")): Set<string> {
  const keys = new Set<string>();
  const add = (s: string) => keys.add(unescape(s));
  const patterns = [
    new RegExp(String.raw`\bt\(\s*${STR}`, "g"),
    new RegExp(String.raw`titleFor\(\s*${STR}`, "g"),
    new RegExp(String.raw`\btn\(\s*${STR}\s*,\s*${STR}`, "g"),
    new RegExp(String.raw`\blabel: ${STR}`, "g"),
    // Zod messages and other strings that are translated at render time
    new RegExp(String.raw`message: ${STR}`, "g"),
    new RegExp(String.raw`\.(?:min|max|email|refine)\([^"\n]*?,?\s*${STR}\)`, "g"),
    new RegExp(String.raw`\.regex\(/[^/]+/,\s*${STR}\)`, "g"),
    new RegExp(String.raw`first \?\? ${STR}`, "g"),
    new RegExp(String.raw`submit\(v, ${STR}`, "g"),
    new RegExp(String.raw`^\s+(?:RADIO|MULTIPLE_CHOICE|TEXT|LINEAR_SCALE): ${STR}`, "gm"),
    new RegExp(String.raw`(?:DRAFT|ACTIVE|CLOSED): "([A-Z][a-z]+)"`, "g"),
  ];
  for (const file of walk(root)) {
    const src = readFileSync(file, "utf8");
    for (const re of patterns) {
      for (const m of Array.from(src.matchAll(re))) for (const g of m.slice(1)) if (g) add(g);
    }
  }
  return keys;
}
