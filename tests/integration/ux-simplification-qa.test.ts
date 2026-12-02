import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import {
  admin,
  createCandidate as seedCandidate,
  createJob,
  createOrg,
  createUser,
  currentRulesVersion,
  effectiveTerms,
  publishTerms,
  sharingConsent,
  sql,
  termsOf,
  type TestUser,
} from "./helpers";
import { permissionsFor, type MembershipRole } from "@/server/authorization/permissions";
import type { RequestContext } from "@/server/auth/context";
import { AuthorizationError } from "@/server/auth/errors";

/**
 * QA (HARDEN) for the ux-simplification work, server side. Server Actions are called directly with
 * forged FormData, as the real code runs (guard + Zod + the user-scoped client + RLS + the real RPCs
 * on the local stack). Only the Next.js request plumbing is replaced:
 *   - `createClient()` returns the acting test user's signed-in client (RLS and auth.uid() apply);
 *   - `getGlobalT()` returns the message key, so results are asserted on stable keys;
 *   - `revalidatePath` is a no-op (no request store outside Next).
 * Query functions take a RequestContext built from the same signed-in client (the tenant id a real
 * request derives from the membership), so RLS is the only thing that decides what comes back.
 */
const acting = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/server/supabase/server", () => ({ createClient: async () => acting.client }));
vi.mock("@/i18n/server", () => ({ getGlobalT: async () => (key: string) => key, getLocale: async () => "en" }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { createOrganization } = await import("@/features/organizations/actions");
const { createCandidate, updateCandidate } = await import("@/features/candidates/actions");
const { lookupReferralSummary } = await import("@/features/admin/actions");
const { getOrganizationCountry } = await import("@/features/candidates/queries");
const { getOrgCountry, getLatestJobTerms, listJobs } = await import("@/features/jobs/queries");
const { listReceivedQueue, receivedCounts, listSentByJob } = await import("@/features/referrals/queries");
const { listPlacementsPage } = await import("@/features/commissions/queries");
const { listNotifications } = await import("@/features/notifications/queries");
const { listAuditEvents } = await import("@/features/audit/queries");

const uniq = () => randomUUID().slice(0, 8);
const one = (q: string) => sql(q)[0];
const as = (u: TestUser) => {
  acting.client = u.client;
};

function ctxFor(u: TestUser, orgId: string, role: MembershipRole = "org_admin"): RequestContext {
  return { userId: u.id, organizationId: orgId, membershipRole: role, permissions: permissionsFor(role), db: u.client } as unknown as RequestContext;
}

type Outcome = { redirect?: string; notFound?: boolean; result?: { ok: boolean; error?: string; fieldErrors?: Record<string, string[] | undefined> } };
/** Runs an action; Next's redirect()/notFound() throw control-flow errors, which are captured here. */
async function run(fn: () => Promise<unknown>): Promise<Outcome> {
  try {
    return { result: (await fn()) as Outcome["result"] };
  } catch (e) {
    const digest = String((e as { digest?: string }).digest ?? "");
    if (digest.startsWith("NEXT_REDIRECT")) return { redirect: digest.split(";")[2] };
    if (digest.includes("404")) return { notFound: true };
    throw e;
  }
}

function fd(values: Record<string, string | File | undefined>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) if (v !== undefined) f.set(k, v);
  return f;
}

let owner: TestUser, rec: TestUser, src: TestUser, srcRec: TestUser, outsider: TestUser, platform: TestUser;
let orgB: { id: string; slug: string }, orgA: { id: string; slug: string }, orgC: { id: string; slug: string };
const tag = uniq();
const names = { A: `UXQ Source ${tag}`, B: `UXQ Hiring ${tag}`, C: `UXQ Outsider ${tag}` };

beforeAll(async () => {
  [owner, rec, src, srcRec, outsider, platform] = await Promise.all([
    createUser("uxq-owner"),
    createUser("uxq-rec"),
    createUser("uxq-src"),
    createUser("uxq-srcrec"),
    createUser("uxq-out"),
    createUser("uxq-admin", { platformAdmin: true }),
  ]);
  orgB = await createOrg(owner, names.B);
  orgA = await createOrg(src, names.A);
  orgC = await createOrg(outsider, names.C);
  sql(`update public.organizations set country = 'FR' where id = '${orgB.id}'`);
  sql(`update public.organizations set country = 'BR' where id = '${orgC.id}'`);
  for (const [org, u, role] of [[orgB.id, rec, "recruiter"], [orgA.id, srcRec, "recruiter"]] as const) {
    const { error } = await admin().from("organization_memberships").insert({ organization_id: org, user_id: u.id, role, status: "active" });
    if (error) throw error;
  }
});
beforeEach(() => sql(`delete from app.rate_limits where user_id in ('${[owner, rec, src, srcRec, outsider, platform].map((u) => u.id).join("','")}')`));
afterAll(() => {
  acting.client = null;
});

// -------------------------------------------------------------------------------------------------
describe("1. createOrganization (onboarding without profile fields; N10 BR-6 still enforced)", () => {
  async function form(u: TestUser, over: Record<string, string | undefined> = {}) {
    const slug = `uxq-org-${uniq()}`;
    return {
      slug,
      data: fd({
        name: `UXQ New ${uniq()}`, slug, country: "CA", currency: "CAD",
        rulesVersionId: await currentRulesVersion(), rulesLocale: "en", acceptOrg: "on", acceptMember: "on",
        ...over,
      }),
    };
  }
  const orgBySlug = (slug: string) => one(`select count(*) from public.organizations where slug = '${slug}'`);

  it("creating another org keeps the profile's headline / specialties / regions, even when forged fields are posted", async () => {
    const u = await createUser("uxq-second");
    await createOrg(u, `UXQ First ${uniq()}`);
    const { error } = await admin().from("profiles").update({ headline: "Tech recruiter, Montreal", specialties: ["engineering", "data"], regions: ["QC", "ON"] }).eq("id", u.id);
    if (error) throw error;
    as(u);
    const { slug, data } = await form(u, { headline: "HACKED", specialties: "x,y", regions: "z" });
    const out = await run(() => createOrganization(null, data));
    expect(out.redirect).toBe(`/workspace/${slug}/overview`);
    const p = (await admin().from("profiles").select("headline, specialties, regions, onboarded_at").eq("id", u.id).single()).data!;
    expect(p).toMatchObject({ headline: "Tech recruiter, Montreal", specialties: ["engineering", "data"], regions: ["QC", "ON"] });
    expect(p.onboarded_at).not.toBeNull();
    const org = (await admin().from("organizations").select("id, country, default_currency").eq("slug", slug).single()).data!;
    expect(org).toMatchObject({ country: "CA", default_currency: "CAD" });
    expect(one(`select role from public.organization_memberships where organization_id = '${org.id}' and user_id = '${u.id}'`)).toBe("org_admin");
  });

  it("first org for a new user: no profile fields required, profile fields stay empty", async () => {
    const u = await createUser("uxq-first");
    as(u);
    const { slug, data } = await form(u);
    expect((await run(() => createOrganization(null, data))).redirect).toBe(`/workspace/${slug}/overview`);
    const p = (await admin().from("profiles").select("headline, specialties, regions").eq("id", u.id).single()).data!;
    expect(p.headline ?? null).toBeNull();
  });

  it.each([
    ["no org acceptance", { acceptOrg: undefined }],
    ["no member acceptance", { acceptMember: undefined }],
    ["acceptances posted as 'false'", { acceptOrg: "false", acceptMember: "false" }],
    ["no rules version", { rulesVersionId: undefined }],
    ["a stale / unknown rules version", { rulesVersionId: randomUUID() }],
    ["no rules locale", { rulesLocale: undefined }],
  ])("refused by the database with %s: no org, no membership", async (_label, over) => {
    const u = await createUser("uxq-norules");
    as(u);
    const { slug, data } = await form(u, over as Record<string, string | undefined>);
    const out = await run(() => createOrganization(null, data));
    expect(out.redirect).toBeUndefined();
    expect(out.result?.ok).toBe(false);
    expect(orgBySlug(slug)).toBe("0");
    expect(one(`select count(*) from public.organization_memberships where user_id = '${u.id}'`)).toBe("0");
  });
});

// -------------------------------------------------------------------------------------------------
describe("2. createCandidate with resume + optional activation; updateCandidate legal basis", () => {
  const PDF = () => new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a])], "cv.pdf", { type: "application/pdf" });
  const consentOk = { intent: "activate", consentLegalBasis: "contract", consentScope: "Recruitment for software roles", consentEvidence: "Signed intake form 2026-11-10" };
  const byName = (orgId: string, name: string) =>
    sql(`select id || '|' || status || '|' || legal_basis || '|' || owner_id from public.candidates where organization_id = '${orgId}' and full_name = '${name}'`);
  const countAnywhere = (name: string) => one(`select count(*) from public.candidates where full_name = '${name}'`);
  const docs = (candidateId: string) => sql(`select storage_path || '|' || mime_type from public.candidate_documents where candidate_id = '${candidateId}'`);
  const cleanupStorage = async (paths: string[]) => {
    if (paths.length) await admin().storage.from("candidate-documents").remove(paths);
  };

  it("plain create: draft, legal_basis defaults to consent, no consent row, redirect created=1", async () => {
    as(owner);
    const name = `UXQ Plain ${uniq()}`;
    const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name })));
    const [row] = byName(orgB.id, name);
    expect(row).toBeDefined();
    const [cid, status, basis] = row.split("|");
    expect(out.redirect).toBe(`/workspace/${orgB.slug}/candidates/${cid}?created=1`);
    expect([status, basis]).toEqual(["draft", "consent"]);
    expect(one(`select count(*) from public.candidate_consents where candidate_id = '${cid}'`)).toBe("0");
  });

  it("intent=activate: consent recorded (kind processing, the posted basis) and matching turned on", async () => {
    as(owner);
    const name = `UXQ Active ${uniq()}`;
    const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, ...consentOk })));
    const [cid, status, basis] = byName(orgB.id, name)[0].split("|");
    expect(out.redirect).toBe(`/workspace/${orgB.slug}/candidates/${cid}?created=1&matching=1`);
    expect([status, basis]).toEqual(["active_for_matching", "contract"]);
    expect(sql(`select kind || '|' || legal_basis || '|' || coalesce(job_id::text, '-') || '|' || recorded_by || '|' || organization_id from public.candidate_consents where candidate_id = '${cid}'`)).toEqual([
      `processing|contract|-|${owner.id}|${orgB.id}`,
    ]);
  });

  it.each([
    ["evidence too short", { consentEvidence: "ok" }, "consentEvidence"],
    ["evidence missing", { consentEvidence: undefined }, "consentEvidence"],
    ["scope too short", { consentScope: "x" }, "consentScope"],
    ["legal basis missing", { consentLegalBasis: undefined }, "consentLegalBasis"],
    ["legal basis forged", { consentLegalBasis: "because" }, "consentLegalBasis"],
  ])("intent=activate with %s: field error on the consent field and NOTHING created", async (_l, over, field) => {
    as(owner);
    const name = `UXQ Invalid ${uniq()}`;
    const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, ...consentOk, ...(over as Record<string, string | undefined>) })));
    expect(out.redirect).toBeUndefined();
    expect(out.result?.ok).toBe(false);
    expect(out.result?.fieldErrors?.[field]?.length).toBeGreaterThan(0);
    expect(countAnywhere(name)).toBe("0");
  });

  it("invalid candidate fields + valid activation: candidate field errors, nothing created; both error sets reported together", async () => {
    as(owner);
    const name = `UXQ Both ${uniq()}`;
    const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, email: "not-an-email", ...consentOk, consentEvidence: "no" })));
    expect(out.result?.ok).toBe(false);
    expect(Object.keys(out.result?.fieldErrors ?? {})).toEqual(expect.arrayContaining(["email", "consentEvidence"]));
    expect(countAnywhere(name)).toBe("0");
  });

  it.each([["not-a-date"], ["2026-13-45"], ["31/12/2027"]])(
    "intent=activate with an unparseable expiry %s is a validation failure: field error on consentExpiresAt and NOTHING created",
    async (expiry) => {
      as(owner);
      const name = `UXQ BadExpiry ${uniq()}`;
      const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, ...consentOk, consentExpiresAt: expiry })));
      // Observed today: the candidate is inserted, the consent insert then fails in Postgres (invalid date) and
      // the action redirects with matching=failed -> a half-created draft from a pure input-validation failure.
      expect({ redirect: out.redirect ?? null, created: countAnywhere(name) }).toEqual({ redirect: null, created: "0" });
      expect(out.result?.fieldErrors?.consentExpiresAt?.length).toBeGreaterThan(0);
    },
  );

  it("intent=activate with an expiry date already in the past: probe (what state results)", async () => {
    as(owner);
    const name = `UXQ PastExpiry ${uniq()}`;
    const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, ...consentOk, consentExpiresAt: "2000-01-01" })));
    const rows = byName(orgB.id, name);
    console.info("[probe past expiry]", JSON.stringify({ redirect: out.redirect, result: out.result, status: rows[0]?.split("|")[1] ?? null }));
    expect(rows.length).toBeLessThanOrEqual(1);
  });

  it("forged tenant / ownership / status / consent fields are ignored", async () => {
    as(rec);
    const name = `UXQ Forged ${uniq()}`;
    const out = await run(() =>
      createCandidate(orgB.slug, null, fd({
        fullName: name, organization_id: orgC.id, organizationId: orgC.id, owner_id: owner.id, ownerId: owner.id, status: "active_for_matching",
        legal_basis: "contract", candidateId: randomUUID(), kind: "job_sharing", jobId: randomUUID(), consentKind: "job_sharing",
        ...consentOk,
      })),
    );
    expect(out.redirect).toContain("matching=1");
    const [cid, status, , ownerId] = byName(orgB.id, name)[0].split("|");
    expect([status, ownerId]).toEqual(["active_for_matching", rec.id]);
    expect(byName(orgC.id, name)).toEqual([]);
    expect(sql(`select kind || '|' || coalesce(job_id::text, '-') || '|' || candidate_id from public.candidate_consents where candidate_id = '${cid}'`)).toEqual([`processing|-|${cid}`]);
    // without intent=activate a forged status is ignored (always draft)
    const n2 = `UXQ ForgedStatus ${uniq()}`;
    await run(() => createCandidate(orgB.slug, null, fd({ fullName: n2, status: "active_for_matching", ...consentOk, intent: "Activate", intentx: "activate" })));
    expect(byName(orgB.id, n2)[0].split("|")[1]).toBe("draft");
  });

  it("a slug of an org the caller doesn't belong to is not-found and writes nothing", async () => {
    as(outsider);
    const name = `UXQ CrossTenant ${uniq()}`;
    const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, ...consentOk, resumeFile: PDF() })));
    expect(out.notFound).toBe(true);
    expect(countAnywhere(name)).toBe("0");
  });

  it("a valid PDF resume is stored under <caller org>/<candidate>/ and recorded", async () => {
    as(rec);
    const name = `UXQ Resume ${uniq()}`;
    const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, resumeFile: PDF() })));
    const [cid] = byName(orgB.id, name)[0].split("|");
    expect(out.redirect).toBe(`/workspace/${orgB.slug}/candidates/${cid}?created=1`);
    const d = docs(cid);
    expect(d).toHaveLength(1);
    const [path, mime] = d[0].split("|");
    expect(path).toMatch(new RegExp(`^${orgB.id}/${cid}/[0-9a-f-]{36}\\.pdf$`));
    expect(mime).toBe("application/pdf");
    expect(one(`select count(*) from storage.objects where bucket_id = 'candidate-documents' and name = '${path}'`)).toBe("1");
    expect(one(`select sum(hits) from app.rate_limits where user_id = '${rec.id}' and bucket = 'candidate.upload'`)).toBe("1");
    await cleanupStorage([path]);
  });

  it("a wrong-type resume does not block creation and stores nothing", async () => {
    as(rec);
    const name = `UXQ BadType ${uniq()}`;
    const exe = new File([new Uint8Array([0x4d, 0x5a, 0, 0])], "cv.exe", { type: "application/x-msdownload" });
    const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, resumeFile: exe })));
    const [cid] = byName(orgB.id, name)[0].split("|");
    expect(out.redirect).toMatch(new RegExp(`/candidates/${cid}\\?created=1`));
    expect(docs(cid)).toEqual([]);
    expect(one(`select count(*) from storage.objects where bucket_id = 'candidate-documents' and name like '${orgB.id}/${cid}/%'`)).toBe("0");
  });

  it("an oversized PDF does not block creation, stores nothing and flags resume=failed", async () => {
    as(rec);
    const name = `UXQ Big ${uniq()}`;
    const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "cv.pdf", { type: "application/pdf" });
    const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, resumeFile: big })));
    const [cid] = byName(orgB.id, name)[0].split("|");
    expect(out.redirect).toBe(`/workspace/${orgB.slug}/candidates/${cid}?created=1&resume=failed`);
    expect(docs(cid)).toEqual([]);
    expect(one(`select count(*) from storage.objects where bucket_id = 'candidate-documents' and name like '${orgB.id}/${cid}/%'`)).toBe("0");
  });

  it("the upload rate limit (candidate.upload, 30/h) also applies to the create-time resume: over it, candidate saved, no file", async () => {
    as(rec);
    for (let i = 0; i < 30; i++) await rec.client.rpc("consume_rate_limit", { p_bucket: "candidate.upload", p_limit: 30, p_window_seconds: 3600 });
    const name = `UXQ Limited ${uniq()}`;
    const out = await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, resumeFile: PDF(), ...consentOk })));
    const [cid, status] = byName(orgB.id, name)[0].split("|");
    expect(out.redirect).toBe(`/workspace/${orgB.slug}/candidates/${cid}?created=1&resume=failed&matching=1`);
    expect(status).toBe("active_for_matching");
    expect(docs(cid)).toEqual([]);
  });

  it("updateCandidate without legalBasis keeps the stored legal_basis; a posted one still applies", async () => {
    as(owner);
    const name = `UXQ Update ${uniq()}`;
    await run(() => createCandidate(orgB.slug, null, fd({ fullName: name, ...consentOk, consentLegalBasis: "legitimate_interest" })));
    const [cid] = byName(orgB.id, name)[0].split("|");
    const out = await run(() => updateCandidate(orgB.slug, cid, null, fd({ fullName: `${name} edited`, headline: "Data engineer" })));
    expect(out.redirect).toBe(`/workspace/${orgB.slug}/candidates/${cid}?updated=1`);
    expect(one(`select legal_basis || '|' || status from public.candidates where id = '${cid}'`)).toBe("legitimate_interest|active_for_matching");
    await run(() => updateCandidate(orgB.slug, cid, null, fd({ fullName: `${name} edited`, legalBasis: "contract" })));
    expect(one(`select legal_basis from public.candidates where id = '${cid}'`)).toBe("contract");
  });

  it("updateCandidate on another org's candidate id: not found, nothing changed", async () => {
    const victim = await seedCandidate(outsider, orgC.id, { full_name: "UXQ Victim", legal_basis: "contract" });
    as(owner);
    const out = await run(() => updateCandidate(orgB.slug, victim, null, fd({ fullName: "Pwned" })));
    expect(out.result?.ok).toBe(false);
    expect(one(`select full_name || '|' || legal_basis from public.candidates where id = '${victim}'`)).toBe("UXQ Victim|contract");
  });
});

// -------------------------------------------------------------------------------------------------
describe("3. org country and latest job terms are tenant-scoped", () => {
  it("getOrganizationCountry / getOrgCountry return the caller's own org country only", async () => {
    expect(await getOrganizationCountry(ctxFor(owner, orgB.id))).toBe("FR");
    expect(await getOrgCountry(ctxFor(rec, orgB.id, "recruiter"))).toBe("FR");
    // A context whose tenant id isn't the caller's org: RLS returns nothing.
    expect(await getOrganizationCountry(ctxFor(owner, orgC.id))).toBeNull();
    expect(await getOrgCountry(ctxFor(owner, orgC.id))).toBeNull();
  });

  it("getOrgCountry / getLatestJobTerms require jobs:read", async () => {
    const noRead = { ...ctxFor(owner, orgB.id), permissions: [] } as unknown as RequestContext;
    await expect(getOrgCountry(noRead)).rejects.toBeInstanceOf(AuthorizationError);
    await expect(getLatestJobTerms(noRead)).rejects.toBeInstanceOf(AuthorizationError);
  });

  it("getLatestJobTerms: the org's newest job version; never another org's, even a partner whose terms it can read", async () => {
    const u = await createUser("uxq-terms");
    const o = await createOrg(u, `UXQ Terms ${uniq()}`);
    expect(await getLatestJobTerms(ctxFor(u, o.id))).toBeNull();
    const j1 = await createJob(u, o.id, { accepts_external_referrals: false, title: "T1" });
    await publishTerms(u, j1, { p_rate_bps: 1800 });
    const j2 = await createJob(u, o.id, { accepts_external_referrals: false, title: "T2" });
    await publishTerms(u, j2, { p_rate_bps: 2250, p_guarantee_days: 60 });
    expect(await getLatestJobTerms(ctxFor(u, o.id))).toMatchObject({ rateBps: 2250, guaranteeDays: 60 });

    // B publishes 27 %; A has a referral on that job, so A can read B's terms through RLS (can_read_referral_terms).
    const job = await createJob(owner, orgB.id, { accepts_external_referrals: false, title: `UXQ T ${uniq()}` });
    await publishTerms(owner, job, { p_rate_bps: 2700 });
    const cand = await seedCandidate(src, orgA.id);
    const consent = await sharingConsent(src, orgA.id, cand, job);
    const { error } = await src.client.rpc("submit_referral", {
      p_candidate: cand, p_job: job, p_terms_version: await termsOf(job), p_fields: ["headline"], p_document_ids: [], p_consent: consent, p_idempotency_key: randomUUID(),
    }).single();
    if (error) throw error;
    const aLatest = await getLatestJobTerms(ctxFor(src, orgA.id));
    expect(aLatest?.rateBps).not.toBe(2700);
    // And with a context pointing at B, A's client still only gets what RLS allows (never a fabricated result).
    const forged = await getLatestJobTerms(ctxFor(outsider, orgB.id));
    expect(forged).toBeNull();
  });
});

// -------------------------------------------------------------------------------------------------
describe("4. job validation unchanged: the database still refuses unattested terms on a draft (N3 BR-1)", () => {
  it("save_job_terms without the attestation is refused, even for a draft job; nothing published", async () => {
    const job = await createJob(owner, orgB.id, { accepts_external_referrals: false, status: "draft", title: `UXQ Draft ${uniq()}` });
    const { error } = await owner.client.rpc("save_job_terms", {
      p_job: job, p_fee_basis: "pct_base", p_rate_bps: 2000, p_search_type: "contingent_shared", p_attested: false, p_guarantee_days: 90,
      p_guarantee_remedy: "replacement_then_prorata", p_payment_terms_days: 30, p_ownership_months: 6, p_open: true,
    } as never);
    expect(error?.message).toMatch(/terms_attestation_required/);
    expect(one(`select count(*) from public.job_terms_versions where job_id = '${job}'`)).toBe("0");
    expect(one(`select accepts_external_referrals::text from public.jobs where id = '${job}'`)).toBe("false");
  });
});

// -------------------------------------------------------------------------------------------------
describe("5. lookupReferralSummary (platform admin only)", () => {
  let referralId: string;
  beforeAll(async () => {
    const job = await createJob(owner, orgB.id, { accepts_external_referrals: false, title: `UXQ Lookup ${tag}` });
    await publishTerms(owner, job);
    const cand = await seedCandidate(src, orgA.id, { full_name: "UXQ Lookup Person" });
    const consent = await sharingConsent(src, orgA.id, cand, job);
    const { data, error } = await src.client.rpc("submit_referral", {
      p_candidate: cand, p_job: job, p_terms_version: await termsOf(job), p_fields: ["headline"], p_document_ids: [], p_consent: consent, p_idempotency_key: randomUUID(),
    }).single();
    if (error) throw error;
    referralId = data!.referral_id!;
  });

  it.each([["job owner", () => owner], ["sourcing recruiter", () => src], ["outsider", () => outsider]])("%s: forbidden, no data", async (_l, who) => {
    as(who());
    const r = (await lookupReferralSummary(referralId)) as { ok: boolean; error?: string; data?: unknown };
    expect(r.ok).toBe(false);
    expect(r.error).toBe("errors.forbidden");
    expect(r.data).toBeUndefined();
  });

  it("platform admin: only job title and the two orgs; null for an unknown id; invalid id refused", async () => {
    as(platform);
    const r = await lookupReferralSummary(referralId);
    expect(r).toEqual({ ok: true, data: { jobTitle: `UXQ Lookup ${tag}`, sourcingOrgId: orgA.id, sourcingOrg: names.A, hiringOrgId: orgB.id, hiringOrg: names.B } });
    expect(JSON.stringify(r)).not.toContain("UXQ Lookup Person");
    expect(await lookupReferralSummary(randomUUID())).toEqual({ ok: true, data: null });
    for (const bad of ["", "not-a-uuid", `${referralId}' or 1=1`, "*", null as unknown as string, { id: referralId } as unknown as string]) {
      const x = await lookupReferralSummary(bad);
      expect(x.ok).toBe(false);
    }
  });
});

// -------------------------------------------------------------------------------------------------
describe("6. search + pagination only narrow the viewer's own result set", () => {
  let jobTitle: string, realName: string, label: string, referralId: string, otherRef: string, cRef: string, placementId: string;

  beforeAll(async () => {
    // A → B referral with a distinctive candidate name and job title.
    jobTitle = `Quokka Wrangler ${tag}`;
    realName = `Zephyrine Okonkwo-${tag}`;
    const job = await createJob(owner, orgB.id, { accepts_external_referrals: false, title: jobTitle });
    await publishTerms(owner, job);
    const cand = await seedCandidate(src, orgA.id, { full_name: realName, headline: "Platform engineer" });
    const consent = await sharingConsent(src, orgA.id, cand, job);
    const sub = await src.client.rpc("submit_referral", {
      p_candidate: cand, p_job: job, p_terms_version: await termsOf(job), p_fields: ["headline", "skills"], p_document_ids: [], p_consent: consent, p_idempotency_key: randomUUID(),
    }).single();
    if (sub.error) throw sub.error;
    referralId = sub.data!.referral_id!;
    label = one(`select candidate_label from public.referrals where id = '${referralId}'`);

    // A second A → B referral by A's plain recruiter (RD-036: the recruiter sees only its own).
    const job2 = await createJob(owner, orgB.id, { accepts_external_referrals: false, title: `Otter Herder ${tag}` });
    await publishTerms(owner, job2);
    const cand2 = await seedCandidate(srcRec, orgA.id, { full_name: `Bartholomew Recruiterowned-${tag}` });
    const consent2 = await sharingConsent(srcRec, orgA.id, cand2, job2);
    const sub2 = await srcRec.client.rpc("submit_referral", {
      p_candidate: cand2, p_job: job2, p_terms_version: await termsOf(job2), p_fields: ["headline"], p_document_ids: [], p_consent: consent2, p_idempotency_key: randomUUID(),
    }).single();
    if (sub2.error) throw sub2.error;
    otherRef = sub2.data!.referral_id!;

    // An unrelated C ↔ A referral whose job title also contains the tag (C's job; A sources).
    const cJob = await createJob(outsider, orgC.id, { accepts_external_referrals: false, title: `Quokka Wrangler ${tag} (C)` });
    await publishTerms(outsider, cJob);
    const cCand = await seedCandidate(src, orgA.id, { full_name: `${realName} Twin` });
    const cConsent = await sharingConsent(src, orgA.id, cCand, cJob);
    const sub3 = await src.client.rpc("submit_referral", {
      p_candidate: cCand, p_job: cJob, p_terms_version: await termsOf(cJob), p_fields: ["headline"], p_document_ids: [], p_consent: cConsent, p_idempotency_key: randomUUID(),
    }).single();
    if (sub3.error) throw sub3.error;
    cRef = sub3.data!.referral_id!;

    // A placement on the first referral (accepted → confirmed → interviewing → offer → hire).
    const move = async (to: string) => {
      const v = Number(one(`select version from public.referrals where id = '${referralId}'`));
      const { error } = await owner.client.rpc("transition_referral", { p_referral: referralId, p_to: to as never, p_reason: "", p_expected_version: v });
      if (error) throw new Error(`${to}: ${error.message}`);
    };
    await move("accepted");
    const c = await src.client.rpc("confirm_agreement", { p_referral: referralId });
    if (c.error) throw c.error;
    await move("interviewing");
    await move("offer");
    const hire = await owner.client.rpc("report_hire", {
      p_referral: referralId, p_start_date: one(`select (now() at time zone 'America/Toronto')::date::text`),
      p_expected_version: Number(one(`select version from public.referrals where id = '${referralId}'`)), p_terms_version: effectiveTerms(referralId), p_base_minor: 10_000_000,
    } as never);
    if (hire.error) throw hire.error;
    placementId = hire.data as unknown as string;
  });

  const ids = (rows: { id: string }[]) => rows.map((r) => r.id);
  const sentIds = async (ctx: RequestContext, q?: string) => (await listSentByJob(ctx, { q })).flatMap((g: { rows?: { id: string }[]; referrals?: { id: string }[] }) => ids((g.rows ?? g.referrals ?? []) as { id: string }[]));
  const allBuckets = async (ctx: RequestContext, q?: string) => {
    const out: string[] = [];
    for (const bucket of ["review", "active", "closed"] as const) out.push(...ids((await listReceivedQueue(ctx, { bucket, sort: "newest", page: 1, q })).rows));
    return out;
  };

  it("received side (job owner): finds by label, job title, source org name; NOT by the candidate's real name", async () => {
    const b = ctxFor(owner, orgB.id);
    expect(await allBuckets(b, jobTitle)).toEqual([referralId]);
    expect(await allBuckets(b, label.slice(0, 20))).toContain(referralId);
    expect(await allBuckets(b, names.A)).toEqual(expect.arrayContaining([referralId, otherRef]));
    expect(await allBuckets(b, realName)).toEqual([]);
    expect(await allBuckets(b, "Zephyrine")).toEqual([]);
    expect(await allBuckets(b, "Bartholomew")).toEqual([]);
    // Another org's name / job titles never surface their rows.
    expect(await allBuckets(b, names.C)).toEqual([]);
    expect(await allBuckets(b, `${tag} (C)`)).toEqual([]);
    expect(await allBuckets(b, tag)).not.toContain(cRef);
  });

  it("received side: counts match the rows the same term returns", async () => {
    const b = ctxFor(owner, orgB.id);
    for (const q of [jobTitle, names.A, realName, "", tag]) {
      const counts = await receivedCounts(b, undefined, q);
      for (const bucket of ["review", "active", "closed"] as const) {
        const { rows, total } = await listReceivedQueue(b, { bucket, sort: "newest", page: 1, q });
        expect(counts[bucket]).toBe(total);
        expect(rows.length).toBeLessThanOrEqual(total);
      }
    }
  });

  it("sent side (source admin): finds by real candidate name, job title, target org; never C's referrals by B's name", async () => {
    const a = ctxFor(src, orgA.id);
    expect(await sentIds(a, realName)).toEqual(expect.arrayContaining([referralId, cRef])); // "<name> Twin" also contains it
    expect(await sentIds(a, `${realName} Twin`)).toEqual([cRef]);
    expect(await sentIds(a, jobTitle)).toEqual(expect.arrayContaining([referralId, cRef]));
    expect(await sentIds(a, names.B)).toEqual(expect.arrayContaining([referralId, otherRef]));
    expect(await sentIds(a, names.B)).not.toContain(cRef);
    expect(await sentIds(a, names.C)).toEqual([cRef]);
  });

  it("sent side (plain recruiter, RD-036): search never reveals a colleague's referral", async () => {
    const r = ctxFor(srcRec, orgA.id, "recruiter");
    const all = await sentIds(r);
    expect(all).toContain(otherRef);
    expect(all).not.toContain(referralId);
    expect(await sentIds(r, realName)).toEqual([]);
    expect(await sentIds(r, names.B)).toEqual([otherRef]);
  });

  it("outsider org: every term returns nothing of A/B", async () => {
    const c = ctxFor(outsider, orgC.id);
    for (const q of [jobTitle, realName, names.A, names.B, label]) {
      expect(await allBuckets(c, q)).not.toEqual(expect.arrayContaining([referralId]));
      expect(await allBuckets(c, q)).not.toContain(otherRef);
    }
  });

  const PAYLOADS = [
    "x,id.gt.0", "x),or(id.not.is.null", ")", "(", ",", "%", "*", "**", ".", "..", "\"", "'", "\\", "\\\\", "%25", "%2C",
    `${tag}*`, "a.b.c", "id.eq.1", "or=(id.not.is.null)", "x;y", "ilike.%", ":", "[]", "{}", "  ", "\u0000", "é漢字🙂",
    "a".repeat(5000), `Quokka Wrangler ${tag},candidate_label.ilike.*`, `*${tag}*`,
  ];

  it.each(PAYLOADS.map((p) => [p.length > 40 ? `${p.slice(0, 20)}…(${p.length})` : JSON.stringify(p), p]))(
    "received / sent / commissions / audit search with %s: no error, only a subset of the unfiltered set",
    async (_label, q) => {
      const b = ctxFor(owner, orgB.id);
      const a = ctxFor(src, orgA.id);
      const recvAll = new Set(await allBuckets(b));
      for (const id of await allBuckets(b, q)) expect(recvAll.has(id)).toBe(true);
      const sentAll = new Set(await sentIds(a));
      for (const id of await sentIds(a, q)) expect(sentAll.has(id)).toBe(true);
      const plAll = new Set(ids((await listPlacementsPage(b, {})).rows));
      for (const id of ids((await listPlacementsPage(b, { q })).rows)) expect(plAll.has(id)).toBe(true);
      const auAll = (await listAuditEvents(b, {})).total;
      expect((await listAuditEvents(b, { q })).total).toBeLessThanOrEqual(auAll);
      const jobsAll = (await listJobs(b, {})).total;
      expect((await listJobs(b, { q })).total).toBeLessThanOrEqual(jobsAll);
    },
  );

  it("commissions search (referrals!inner + referencedTable): finds the placement by job title / label for both sides, nothing for others", async () => {
    const b = ctxFor(owner, orgB.id);
    const a = ctxFor(src, orgA.id);
    const c = ctxFor(outsider, orgC.id);
    const unfiltered = await listPlacementsPage(b, {});
    expect(ids(unfiltered.rows)).toContain(placementId);
    const byTitle = await listPlacementsPage(b, { q: jobTitle });
    expect(ids(byTitle.rows)).toEqual([placementId]);
    expect(byTitle.total).toBe(1);
    expect((byTitle.rows[0] as { referral: { job_title_snapshot: string } | null }).referral?.job_title_snapshot).toBe(jobTitle);
    expect(ids((await listPlacementsPage(b, { q: label.slice(0, 15) })).rows)).toContain(placementId);
    expect(ids((await listPlacementsPage(a, { q: jobTitle })).rows)).toEqual([placementId]);
    expect((await listPlacementsPage(b, { q: `nomatch-${uniq()}` })).total).toBe(0);
    expect((await listPlacementsPage(c, { q: jobTitle })).rows).toEqual([]);
    expect((await listPlacementsPage(b, { q: realName })).total).toBe(0); // the job owner never searches by real name
  });

  it("commissions: requires commissions:read", async () => {
    const noRead = { ...ctxFor(owner, orgB.id), permissions: [] } as unknown as RequestContext;
    await expect(listPlacementsPage(noRead, {})).rejects.toBeInstanceOf(AuthorizationError);
  });

  it.each([2, 50, 1_000_000])("page %i past the end returns an empty page (no PostgREST 416 crash) on every paginated list", async (page) => {
    const b = ctxFor(owner, orgB.id);
    const results = await Promise.allSettled([
      listJobs(b, { page }),
      listPlacementsPage(b, { page }),
      listNotifications(b, { page }),
      listAuditEvents(b, { page }),
      listReceivedQueue(b, { bucket: "closed", sort: "newest", page }),
    ]);
    const failures = results.map((r, i) => (r.status === "rejected" ? `${["jobs", "placements", "notifications", "audit", "received"][i]}: ${(r.reason as { code?: string; message?: string }).code} ${(r.reason as { message?: string }).message}` : null)).filter(Boolean);
    expect(failures).toEqual([]);
  });

  it("page 0 / negative / fractional are clamped by the query layer", async () => {
    const b = ctxFor(owner, orgB.id);
    for (const page of [0, -5]) {
      expect((await listJobs(b, { page })).page).toBe(1);
      expect((await listAuditEvents(b, { page })).page).toBe(1);
      expect((await listNotifications(b, { page })).page).toBe(1);
      expect((await listPlacementsPage(b, { page })).page).toBe(1);
    }
  });
});

// -------------------------------------------------------------------------------------------------
describe("6b. notifications and audit log", () => {
  it("listNotifications: only the caller's own notifications; unread counted; paged by 25", async () => {
    const mark = `uxq-n-${uniq()}`;
    const rows = Array.from({ length: 27 }, (_, i) => ({ user_id: owner.id, organization_id: orgB.id, kind: "system", title: `${mark} ${i}`, body: "b", link: null, read_at: i < 3 ? new Date().toISOString() : null }));
    const other = { user_id: outsider.id, organization_id: orgC.id, kind: "system", title: `${mark} other`, body: "b", link: null };
    const { error } = await admin().from("notifications").insert([...rows, other] as never);
    if (error) throw error;
    const b = ctxFor(owner, orgB.id);
    const p1 = await listNotifications(b, { page: 1 });
    const p2 = await listNotifications(b, { page: 2 });
    expect(p1.rows).toHaveLength(25);
    expect(p1.total).toBeGreaterThanOrEqual(27);
    const titles = [...p1.rows, ...p2.rows].map((r) => r.title);
    expect(titles.filter((t) => t.startsWith(mark))).toHaveLength(27);
    expect(titles).not.toContain(`${mark} other`);
    expect(new Set(ids2(p1.rows)).size + new Set(ids2(p2.rows)).size).toBe(new Set([...ids2(p1.rows), ...ids2(p2.rows)]).size); // no overlap between pages
    expect(p1.unread).toBe(Number(one(`select count(*) from public.notifications where user_id = '${owner.id}' and read_at is null`)));
    // Even with a forged tenant id, the user only ever reads its own rows.
    const forged = await listNotifications(ctxFor(owner, orgC.id), {});
    expect(forged.rows.map((r) => r.title)).not.toContain(`${mark} other`);
  });
  const ids2 = (rows: { id: string }[]) => rows.map((r) => r.id);

  it("listAuditEvents: audit:read required; scoped to the org; search narrows on action / entity type", async () => {
    const mark = `uxq_${uniq()}`;
    const { error } = await admin().from("audit_events").insert([
      { organization_id: orgB.id, action: `${mark}.created`, entity_type: "candidate", entity_id: randomUUID(), metadata: {} },
      { organization_id: orgB.id, action: "candidate.updated", entity_type: `${mark}_thing`, entity_id: randomUUID(), metadata: {} },
      { organization_id: orgC.id, action: `${mark}.leak`, entity_type: "candidate", entity_id: randomUUID(), metadata: {} },
    ] as never);
    if (error) throw error;
    await expect(listAuditEvents(ctxFor(rec, orgB.id, "recruiter"), {})).rejects.toBeInstanceOf(AuthorizationError);
    const b = ctxFor(owner, orgB.id);
    const r = await listAuditEvents(b, { q: mark });
    expect(r.total).toBe(2);
    expect(r.rows.map((x) => x.action).sort()).toEqual([`${mark}.created`, "candidate.updated"].sort());
    // B's admin pointing the context at C gets nothing (RLS).
    expect((await listAuditEvents(ctxFor(owner, orgC.id), { q: mark })).total).toBe(0);
    // A recruiter_manager context (audit:read) is still limited by RLS to its own org.
    const m = await createUser("uxq-mgr");
    await admin().from("organization_memberships").insert({ organization_id: orgB.id, user_id: m.id, role: "recruiter_manager", status: "active" });
    expect((await listAuditEvents(ctxFor(m, orgB.id, "recruiter_manager"), { q: mark })).total).toBe(2);
    expect((await listAuditEvents(ctxFor(m, orgC.id, "recruiter_manager"), { q: mark })).total).toBe(0);
  });
});
