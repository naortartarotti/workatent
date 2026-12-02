import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/supabase/server", () => ({ createClient: async () => null }));

import { pageParam, searchTerm } from "@/lib/search";
import { DEFAULT_DISCLOSURE, DISCLOSURE_FIELDS, DISCLOSURE_GROUPS, DISCLOSURE_KEYS } from "@/features/referrals/disclosure";
import { candidateFormSchema, consentSchema } from "@/features/candidates/schemas";
import { createOrganizationSchema } from "@/features/organizations/schemas";
import { jobFormSchema } from "@/features/jobs/schemas";

/** QA (HARDEN) unit coverage for the ux-simplification work: pure helpers and schemas. */

describe("searchTerm", () => {
  it("returns '' for non-strings and blank input", () => {
    for (const v of [undefined, null, 42, ["a"], { q: "a" }, "", "   ", ",,,", "(%)", "\"\\"]) expect(searchTerm(v)).toBe("");
  });
  it("neutralizes every PostgREST or() delimiter / wildcard / quote", () => {
    for (const raw of ["x,id.gt.0", "x),or(id.not.is.null", "a%b", "say \"hi\"", "back\\slash", "(a,b)"]) {
      expect(searchTerm(raw)).not.toMatch(/[%,()"\\]/);
    }
    expect(searchTerm("x),or(id.not.is.null")).toBe("x  or id.not.is.null");
    expect(searchTerm("  Acme, Inc. (QC)  ")).toBe("Acme  Inc.  QC");
  });
  it("caps at 80 characters after trimming", () => {
    expect(searchTerm("a".repeat(5000))).toHaveLength(80);
    expect(searchTerm(`   ${"b".repeat(90)}`)).toBe("b".repeat(80));
  });
  it("keeps accents, apostrophes and dots (they do not change the filter)", () => {
    expect(searchTerm("Hélène O'Brien Jr.")).toBe("Hélène O'Brien Jr.");
  });
  it("is idempotent", () => {
    for (const raw of ["x),or(id", "  a,b  ", "%%%a"]) expect(searchTerm(searchTerm(raw))).toBe(searchTerm(raw));
  });
});

describe("pageParam", () => {
  it.each([
    [undefined, 1], [null, 1], ["", 1], ["0", 1], ["-3", 1], ["abc", 1], ["NaN", 1], ["Infinity", 1], ["1e400", 1], ["-Infinity", 1],
    ["1", 1], ["2", 2], ["2.9", 2], [" 3 ", 3], ["0x10", 16], ["1e3", 1000], [["2", "3"], 1], [5, 1],
  ])("%j → %i", (raw, want) => {
    expect(pageParam(raw)).toBe(want);
  });
  it("always returns a positive safe integer for any string", () => {
    for (const raw of ["999999999999999999999", "1.5", "-0", "  ", "+7", "7abc"]) {
      const n = pageParam(raw);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("referral disclosure fields (grouping did not change the keys)", () => {
  // The keys and defaults as they were before the composer redesign (HEAD).
  const BEFORE_KEYS = ["headline", "summary", "skills", "seniority", "experience", "languages", "work_arrangements", "location", "availability", "salary_expectation", "mobility", "full_name", "email", "phone"];
  const BEFORE_DEFAULTS = ["headline", "summary", "skills", "seniority", "languages", "work_arrangements", "location", "availability"];
  const BEFORE_IDENTIFYING = ["experience", "full_name", "email", "phone"];

  it("same keys, same order, as the referral schema accepts", () => {
    expect(DISCLOSURE_KEYS).toEqual(BEFORE_KEYS);
    expect(DISCLOSURE_FIELDS.map((f) => f.key)).toEqual(BEFORE_KEYS);
  });
  it("DEFAULT_DISCLOSURE is exactly the previous defaults and contains no identifying field", () => {
    expect([...DEFAULT_DISCLOSURE]).toEqual(BEFORE_DEFAULTS);
    expect(DISCLOSURE_FIELDS.filter((f) => f.identifying).map((f) => f.key)).toEqual(BEFORE_IDENTIFYING);
    for (const k of DEFAULT_DISCLOSURE) expect(BEFORE_IDENTIFYING).not.toContain(k);
  });
  it("every field belongs to exactly one listed group; every group is used; identity holds the contact fields", () => {
    for (const f of DISCLOSURE_FIELDS) expect(DISCLOSURE_GROUPS).toContain(f.group);
    for (const g of DISCLOSURE_GROUPS) expect(DISCLOSURE_FIELDS.some((f) => f.group === g)).toBe(true);
    const covered = DISCLOSURE_GROUPS.flatMap((g) => DISCLOSURE_FIELDS.filter((f) => f.group === g).map((f) => f.key));
    expect(covered.sort()).toEqual([...BEFORE_KEYS].sort());
    expect(DISCLOSURE_FIELDS.filter((f) => f.group === "identity").map((f) => f.key)).toEqual(["full_name", "email", "phone"]);
  });
});

describe("candidate form schema: legalBasis is optional and never defaulted", () => {
  it("absent legalBasis stays undefined (so updateCandidate keeps the stored value)", () => {
    const r = candidateFormSchema.safeParse({ fullName: "Ada" });
    expect(r.success).toBe(true);
    expect(r.success && r.data.legalBasis).toBeUndefined();
  });
  it("a posted legalBasis must be one of the four bases", () => {
    expect(candidateFormSchema.safeParse({ fullName: "Ada", legalBasis: "contract" }).success).toBe(true);
    expect(candidateFormSchema.safeParse({ fullName: "Ada", legalBasis: "because" }).success).toBe(false);
  });
  it("unknown / forged keys are stripped", () => {
    const r = candidateFormSchema.parse({ fullName: "Ada", organization_id: "x", status: "active_for_matching", owner_id: "y" } as Record<string, unknown>);
    expect(r).not.toHaveProperty("organization_id");
    expect(r).not.toHaveProperty("status");
    expect(r).not.toHaveProperty("owner_id");
  });
  it("the consent schema used by intent=activate still requires basis, 5+ char scope and evidence", () => {
    const create = consentSchema.omit({ candidateId: true, jobId: true });
    const ok = { kind: "processing", legalBasis: "consent", scope: "Recruiting", evidence: "Signed form" };
    expect(create.safeParse(ok).success).toBe(true);
    expect(create.safeParse({ ...ok, evidence: "abcd" }).success).toBe(false);
    expect(create.safeParse({ ...ok, evidence: "    abcd   " }).success).toBe(false);
    expect(create.safeParse({ ...ok, scope: "" }).success).toBe(false);
    expect(create.safeParse({ ...ok, legalBasis: undefined }).success).toBe(false);
    expect(create.safeParse({ ...ok, evidence: "x".repeat(2001) }).success).toBe(false);
  });
});

describe("createOrganizationSchema: no profile fields; acceptance fields kept", () => {
  const base = { name: "Acme Talent", slug: "acme-talent", country: "ca", currency: "CAD", rulesVersionId: "9b97b264-a80b-4f92-9f2d-930484235993", rulesLocale: "en", acceptOrg: "on", acceptMember: "on" };
  it("headline / specialties / regions are not part of the parsed output", () => {
    const r = createOrganizationSchema.parse({ ...base, headline: "x", specialties: "a,b", regions: "c" });
    expect(r).not.toHaveProperty("headline");
    expect(r).not.toHaveProperty("specialties");
    expect(r).not.toHaveProperty("regions");
    expect(r).toMatchObject({ country: "CA", acceptOrg: true, acceptMember: true });
  });
  it("acceptances default to false when absent (the database then refuses the org)", () => {
    const r = createOrganizationSchema.parse({ ...base, acceptOrg: undefined, acceptMember: undefined });
    expect(r).toMatchObject({ acceptOrg: false, acceptMember: false });
  });
});

describe("jobs schema unchanged: N3 BR-1 — a job open to partners needs client, permanent contract, fee and attestation, even as a draft", () => {
  const job = { title: "Senior Engineer", workArrangement: "hybrid", contractType: "permanent", salaryCurrency: "CAD", status: "draft", clientName: "Acme Robotics" };
  const card = {
    acceptsExternalReferrals: "on", feeBasis: "pct_base", feeRate: "20", searchType: "contingent_shared",
    guaranteeDays: "90", guaranteeRemedy: "replacement_then_prorata", paymentTermsDays: "30", ownershipMonths: "6", directClientAttested: "on",
  };
  const errs = (input: Record<string, unknown>) => {
    const r = jobFormSchema.safeParse(input);
    return r.success ? null : Object.keys(r.error.flatten().fieldErrors);
  };
  it("a complete open draft passes", () => {
    expect(errs({ ...job, ...card })).toBeNull();
  });
  it.each([
    ["no client name", { clientName: "" }],
    ["a non-permanent contract", { contractType: "contract" }],
    ["no fee rate", { feeRate: "" }],
  ])("an open DRAFT with %s is refused", (_l, over) => {
    expect(errs({ ...job, ...card, ...over })).not.toBeNull();
  });
  it("the attestation is carried to the database (save_job_terms enforces it; see the integration suite)", () => {
    const r = jobFormSchema.safeParse({ ...job, ...card, directClientAttested: undefined });
    expect(r.success && r.data.attested).toBe(false);
    const r2 = jobFormSchema.safeParse({ ...job, ...card });
    expect(r2.success && r2.data.attested).toBe(true);
  });
  it("a draft not open to partners needs none of it", () => {
    expect(errs({ ...job, clientName: "", clientConfidential: "on", contractType: "contract" })).toBeNull();
  });
});

describe("termsFormContext prefill (new-job terms card)", async () => {
  const { termsFormContext } = await import("@/features/jobs/terms-context");
  const split = { ruleName: "Default", ruleVersion: 1, sourcingBps: 5000, jobOwnerBps: 4000, platformBps: 1000 };
  const prefill = {
    versionNo: 3, publishedAt: "2026-11-01T00:00:00Z", kind: "job" as const, feeBasis: "pct_base" as const, rateBps: 2200, flatFeeMinor: null,
    minFeeMinor: 1_500_000, currency: "EUR", searchType: "contingent_shared" as const, guaranteeDays: 60, guaranteeRemedy: "replacement_then_prorata" as const,
    paymentTermsDays: 45, ownershipMonths: 9,
  };
  const row = {
    job_id: "j", terms_version_id: "v", version_no: 2, published_at: "2026-11-02T00:00:00Z", fee_basis: "flat", rate_bps: null, flat_fee_minor: 900_000,
    min_fee_minor: null, currency: "CAD", search_type: "retained", guarantee_days: 90, guarantee_remedy: "refund_prorata", payment_terms_days: 30,
    ownership_months: 6, attested_by_name: "Owner", attested_at: "2026-11-02T00:00:00Z", referral_count: 4,
  };

  it("new job (no row): prefill passed through; no current version, no attestation", () => {
    const c = termsFormContext(null, split, prefill);
    expect(c.prefill).toEqual(prefill);
    expect(c.current).toBeNull();
    expect(c.referralCount).toBe(0);
    expect(JSON.stringify(c.prefill)).not.toMatch(/attest/i);
  });
  it("a job with a current version ignores the prefill", () => {
    const c = termsFormContext(row as never, split, prefill);
    expect(c.prefill).toBeNull();
    expect(c.current).toMatchObject({ feeBasis: "flat", flatFeeMinor: 900_000, attestedByName: "Owner" });
    expect(c.referralCount).toBe(4);
  });
  it("no prefill argument → null (backwards compatible)", () => {
    expect(termsFormContext(null, split).prefill).toBeNull();
  });
});
