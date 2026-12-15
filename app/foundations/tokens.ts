import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";

export type Token = { name: string; value: string; use: string };
export type TokenGroup = { title: string; tokens: Token[] };

// Full literal paths, so the build traces these two files and not the whole project.
const readCss = () => readFileSync(path.join(process.cwd(), "app", "globals.css"), "utf8");
const readDocs = () => readFileSync(path.join(process.cwd(), "docs", "design", "tokens.md"), "utf8");

/** Token groups from docs/design/tokens.md, with values from app/globals.css. */
export function loadTokens(): { groups: TokenGroup[]; mismatches: string[]; value: (name: string) => string } {
  const theme = /@theme static \{([\s\S]*?)\n\}/.exec(readCss())?.[1] ?? "";
  const css = new Map<string, string>();
  for (const [, name, value] of theme.matchAll(/^\s*(--[\w-]+):\s*(.+);$/gm)) {
    if (value !== "initial") css.set(name, value);
  }

  const mismatches: string[] = [];
  const documented = new Set<string>();
  const groups = readDocs()
    .split(/^## /m)
    .slice(1)
    .map((section) => {
      const title = section.slice(0, section.indexOf("\n"));
      const tokens = [...section.matchAll(/^\| `(--[\w-]+)` \| `(.+?)` \| (.*) \|$/gm)].map(([, name, value, use]) => {
        documented.add(name);
        const actual = css.get(name);
        if (actual === undefined) mismatches.push(`${name} is in tokens.md but not in globals.css`);
        else if (actual !== value) mismatches.push(`${name} is ${actual} in globals.css but ${value} in tokens.md`);
        return { name, value: actual ?? value, use };
      });
      return { title, tokens };
    });
  for (const name of css.keys()) {
    if (!documented.has(name)) mismatches.push(`${name} is in globals.css but not in tokens.md`);
  }

  return {
    groups,
    mismatches,
    value: (name) => {
      const v = css.get(name);
      if (!v) throw new Error(`Unknown token ${name}`);
      return v;
    },
  };
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.1 contrast ratio between two #rrggbb colors. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
