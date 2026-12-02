/**
 * Email tokens. Email clients ignore CSS custom properties, so emails need literal values: they are
 * copied here from the global palette in global.css and given email-specific semantic names.
 * `__tests__/email-tokens.test.ts` fails if a value here drifts from global.css.
 */

/** Subset of global.css used by emails (same names, same values). */
export const GLOBAL = {
  white: "#ffffff",
  "gray-50": "#f2f2f3",
  "gray-75": "#f0f0f2",
  "gray-150": "#ececee",
  "gray-450": "#8a8a8f",
  "gray-500": "#63636a",
  "gray-625": "#333333",
  "gray-825": "#1c1c1e",
  "yellow-300": "#f7da82",
  "blue-100": "#cfdcea",
  "violet-100": "#e6d9ee",
  // Single quotes so the stack can sit inside a style="…" attribute.
  "font-family-system":
    "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
} as const;

export const EMAIL = {
  canvas: GLOBAL["gray-50"],
  surface: GLOBAL.white,
  border: GLOBAL["gray-150"],
  ink: GLOBAL["gray-825"],
  body: GLOBAL["gray-625"],
  muted: GLOBAL["gray-500"],
  subtle: GLOBAL["gray-450"],
  soft: GLOBAL["gray-75"],
  brand: GLOBAL["yellow-300"],
  ribbonStart: GLOBAL["blue-100"],
  ribbonMid: GLOBAL["violet-100"],
  onInk: GLOBAL.white,
  font: GLOBAL["font-family-system"],
} as const;
