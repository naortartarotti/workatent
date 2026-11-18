import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GLOBAL } from "../email";

const css = readFileSync(path.resolve(import.meta.dirname, "../global.css"), "utf8");
const norm = (v: string) => v.replace(/["']/g, "'").replace(/\s+/g, " ").trim().toLowerCase();

describe("email tokens", () => {
  it.each(Object.entries(GLOBAL))("%s matches global.css", (name, value) => {
    const match = css.match(new RegExp(`--${name}:\\s*([^;]+);`));
    expect(match, `--${name} is missing from global.css`).not.toBeNull();
    expect(norm(value)).toBe(norm(match![1]));
  });
});
