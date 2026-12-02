/**
 * Fields a sourcing recruiter can disclose. Labels live in `referrals.disclosure.<key>`.
 * `group` only drives how the composer lays out the share chips (`referrals.composer.shareGroups.<group>`).
 */
export const DISCLOSURE_FIELDS = [
  { key: "headline", identifying: false, default: true, group: "profile" },
  { key: "summary", identifying: false, default: true, group: "profile" },
  { key: "skills", identifying: false, default: true, group: "profile" },
  { key: "seniority", identifying: false, default: true, group: "profile" },
  { key: "experience", identifying: true, default: false, group: "profile" },
  { key: "languages", identifying: false, default: true, group: "preferences" },
  { key: "work_arrangements", identifying: false, default: true, group: "preferences" },
  { key: "location", identifying: false, default: true, group: "preferences" },
  { key: "availability", identifying: false, default: true, group: "preferences" },
  { key: "salary_expectation", identifying: false, default: false, group: "preferences" },
  { key: "mobility", identifying: false, default: false, group: "preferences" },
  { key: "full_name", identifying: true, default: false, group: "identity" },
  { key: "email", identifying: true, default: false, group: "identity" },
  { key: "phone", identifying: true, default: false, group: "identity" },
] as const;

export type DisclosureKey = (typeof DISCLOSURE_FIELDS)[number]["key"];
export type DisclosureGroup = (typeof DISCLOSURE_FIELDS)[number]["group"];
export const DISCLOSURE_GROUPS = ["profile", "preferences", "identity"] as const satisfies readonly DisclosureGroup[];
export const DISCLOSURE_KEYS = DISCLOSURE_FIELDS.map((f) => f.key) as [DisclosureKey, ...DisclosureKey[]];
export const DEFAULT_DISCLOSURE = DISCLOSURE_FIELDS.filter((f) => f.default).map((f) => f.key) as DisclosureKey[];
