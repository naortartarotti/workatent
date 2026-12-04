/**
 * Builds the Supabase Auth email templates (Dashboard → Authentication → Emails) from the app's own
 * email layout and en/fr/pt copy, so they look and read exactly like the emails the Send Email Hook sends.
 *
 * These templates are only used when the Send Email Hook is OFF (local dev by default, or as a hosted
 * fallback): with the hook on, Supabase skips them and /api/auth/send-email renders the email itself.
 *
 * Output: supabase/templates/<template>.html (Go templates: one file holding all three languages, picked
 * by the user's `locale` metadata, like the hook does) and supabase/templates/subjects.json.
 *
 *   npm run email:templates
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderEmail } from "../src/server/email/layout";

const LOCALES = ["en", "fr", "pt"] as const;
type Locale = (typeof LOCALES)[number];
type Copy = Record<string, Record<string, string>>;

const copy = Object.fromEntries(
  LOCALES.map((l) => [l, JSON.parse(readFileSync(`src/i18n/messages/${l}/emails.json`, "utf8")) as Copy]),
) as Record<Locale, Copy>;

/** Links land on the app's /auth/confirm (verifyOtp with token_hash), the same route the hook uses. */
const confirm = (type: string, next: string) =>
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=${type}&next=${encodeURIComponent(next)}`;

type Template = {
  /** File name and config.toml key (auth.email.template.<key>). */
  key: string;
  /** Copy block in emails.json. */
  kind: string;
  /** Go-template values for the copy's {placeholders}. */
  vars: Record<string, string>;
  url?: string;
  code?: string;
};

const TEMPLATES: Template[] = [
  { key: "confirmation", kind: "signup", vars: { email: "{{ .Email }}" }, url: confirm("email", "/onboarding") },
  { key: "invite", kind: "invite", vars: { email: "{{ .Email }}" }, url: confirm("invite", "/reset-password") },  // platform admin invitation: choose a password first
  { key: "magic_link", kind: "magiclink", vars: { email: "{{ .Email }}" }, url: confirm("email", "/") },
  // Supabase sends this one template to both the current and the new address, so it uses the copy that
  // names both ("change from A to B, confirm to continue").
  {
    key: "email_change",
    kind: "emailChangeCurrent",
    vars: { email: "{{ .Email }}", newEmail: "{{ .NewEmail }}" },
    url: confirm("email_change", "/"),
  },
  { key: "recovery", kind: "recovery", vars: { email: "{{ .Email }}" }, url: confirm("recovery", "/reset-password") },
  { key: "reauthentication", kind: "reauthentication", vars: { email: "{{ .Email }}", code: "{{ .Token }}" }, code: "{{ .Token }}" },
];

const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);

const NAME = "{{ .Data.full_name }}";
const GREETING_MARK = "%%GREETING%%";

function render(t: Template, locale: Locale) {
  const c = copy[locale];
  const block = c[t.kind];
  const { html } = renderEmail({
    preheader: fill(block.preheader, t.vars),
    heading: fill(block.heading, t.vars),
    paragraphs: [GREETING_MARK, fill(block.body, t.vars)],
    code: t.code ? { label: block.codeLabel, value: t.code } : undefined,
    cta: t.url && block.cta ? { label: block.cta, url: t.url } : undefined,
    note: fill(block.note, t.vars),
    chrome: { linkFallback: c.chrome.linkFallback, footer: c.chrome.footer },
  });
  const greeting = `{{ if .Data.full_name }}${fill(c.chrome.hello, { name: NAME })}{{ else }}${c.chrome.helloAnonymous}{{ end }}`;
  return {
    // The layout HTML-escapes text, which turns the link's "&" into "&amp;": correct inside an href.
    html: html.replace(GREETING_MARK, greeting),
    subject: fill(block.subject, t.vars),
  };
}

/** French or Portuguese by the user's locale metadata, English otherwise (same fallback as the hook). */
// `and` guards users without locale metadata (e.g. admin invites): never compare a missing value.
const byLocale = (pick: (l: Locale) => string) =>
  `{{ if and .Data.locale (eq .Data.locale "fr") }}${pick("fr")}{{ else if and .Data.locale (eq .Data.locale "pt") }}${pick("pt")}{{ else }}${pick("en")}{{ end }}`;

const outDir = join("supabase", "templates");
mkdirSync(outDir, { recursive: true });
const subjects: Record<string, string> = {};

for (const t of TEMPLATES) {
  const r = Object.fromEntries(LOCALES.map((l) => [l, render(t, l)])) as Record<Locale, ReturnType<typeof render>>;
  writeFileSync(join(outDir, `${t.key}.html`), byLocale((l) => r[l].html) + "\n");
  subjects[t.key] = byLocale((l) => r[l].subject);
}
writeFileSync(join(outDir, "subjects.json"), JSON.stringify(subjects, null, 2) + "\n");
console.info(`Wrote ${TEMPLATES.length} templates to ${outDir}/`);
