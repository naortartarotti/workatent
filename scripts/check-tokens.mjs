#!/usr/bin/env node
/**
 * Design-token guard (runs with `npm run lint`). Colors, shadows and fonts must come from the token
 * layers in src/styles/tokens/ (global → semantic → component). Fails on literal colors, Tailwind's
 * built-in palette, arbitrary color/shadow/font values and inline font families anywhere else in src/.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "src");
const ALLOWED = [/^styles\/tokens\//, /__tests__\//];
const EXT = /\.(tsx?|css)$/;

const HUES = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const PREFIX = "bg|text|border|border-[trblxy]|from|via|to|fill|stroke|ring|ring-offset|outline|decoration|divide|placeholder|caret|accent|shadow|inset-shadow|drop-shadow";
const RULES = [
  { name: "literal color (hex)", re: /#[0-9a-fA-F]{3,8}\b(?![-\w])/g, skipCss: false },
  { name: "literal color function", re: /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/g },
  { name: "Tailwind palette color", re: new RegExp(`\\b(?:${PREFIX})-(?:${HUES})-\\d{2,3}\\b`, "g") },
  { name: "Tailwind black/white", re: new RegExp(`\\b(?:${PREFIX})-(?:black|white)\\b`, "g") },
  { name: "arbitrary color/shadow value", re: new RegExp(`\\b(?:${PREFIX})-\\[(?!var\\()[^\\]]*(?:#|rgb|hsl|oklch|color:)[^\\]]*\\]`, "g") },
  { name: "arbitrary font family", re: /\bfont-\[(?!\d)[^\]]+\]/g },
  { name: "inline font family", re: /\bfont-?family\s*:|\bfontFamily\s*:/gi },
];

const files = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (EXT.test(entry)) files.push(full);
  }
})(root);

const problems = [];
for (const file of files) {
  const rel = path.relative(root, file).split(path.sep).join("/");
  if (ALLOWED.some((re) => re.test(rel))) continue;
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    for (const rule of RULES) {
      for (const m of line.matchAll(rule.re)) problems.push(`src/${rel}:${i + 1}  ${rule.name}: ${m[0]}`);
    }
  });
}

if (problems.length) {
  console.error(`Design tokens: ${problems.length} hardcoded value(s). Use a token from src/styles/tokens/ instead.\n`);
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Design tokens: no hardcoded colors, shadows or fonts.");
