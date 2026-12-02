"use server";

import { z } from "zod";

import { guard, id, parse, rateLimit, text } from "@/server/actions/guard";

import { randomUUID, createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { assertCan, getRequestContext, type RequestContext } from "@/server/auth/context";
import { createAdminClient } from "@/server/supabase/admin";
import { fromZodError, toActionError, type ActionResult } from "@/lib/actions/result";
import { formToObject } from "@/lib/validation/form-data";
import { parseMajorToMinor } from "@/lib/money/format";
import { msg } from "@/i18n/translate";
import { ALLOWED_DOC_TYPES, ALLOWED_PHOTO_TYPES, MAX_DOC_BYTES, MAX_PHOTO_BYTES, candidateFormSchema, consentSchema, statusSchema, type CandidateFormValues } from "./schemas";

function toRow(v: CandidateFormValues) {
  const toMinor = (n: number | null) => (n === null ? null : parseMajorToMinor(String(n), v.salaryCurrency));
  return {
    full_name: v.fullName,
    email: v.email,
    phone: v.phone,
    headline: v.headline,
    summary: v.summary,
    location_city: v.locationCity,
    location_region: v.locationRegion,
    location_country: v.locationCountry,
    // The scope is the source of truth when set; the matching engine still reads the boolean.
    open_to_relocation: v.relocationScope ? v.relocationScope !== "none" : v.openToRelocation,
    relocation_scope: v.relocationScope,
    relocation_destinations: v.relocationScope && v.relocationScope !== "none" ? v.relocationDestinations : [],
    travel_availability: v.travelAvailability,
    has_passport: v.hasPassport,
    passport_countries: v.hasPassport ? v.passportCountries : [],
    work_authorization: v.workAuthorization,
    linkedin_url: v.linkedinUrl,
    postal_code: v.postalCode,
    work_arrangements: v.workArrangements,
    seniority: v.seniority,
    years_experience: v.yearsExperience,
    skills: v.skills,
    languages: v.languages,
    tags: v.tags,
    salary_expectation_min: toMinor(v.salaryMin),
    salary_expectation_max: toMinor(v.salaryMax),
    salary_currency: v.salaryCurrency,
    available_from: v.availableFrom,
    notes: v.notes,
    source_detail: v.sourceDetail,
    ...(v.legalBasis ? { legal_basis: v.legalBasis } : {}),
    privacy_notice_given_at: v.privacyNoticeGiven ? new Date().toISOString() : null,
  };
}

/** The optional "Authorization obtained" block on the new-candidate form: the consent record minus the candidate. */
const createConsentSchema = consentSchema.omit({ candidateId: true, jobId: true });
const CONSENT_FIELD: Record<string, string> = { legalBasis: "consentLegalBasis", scope: "consentScope", evidence: "consentEvidence", expiresAt: "consentExpiresAt" };

/**
 * Creates the candidate. Optionally, in the same submit:
 * - `resumeFile`: the resume used to pre-fill the form is kept as a candidate document;
 * - `intent=activate`: records the matching authorization and turns matching on (same rules as the detail page).
 * The candidate is saved first; a failed attachment or activation is reported on the detail page, not lost.
 */
export async function createCandidate(orgSlug: string, _: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    const raw = formToObject(formData, ["workArrangements"]);
    const parsed = candidateFormSchema.safeParse(raw);
    const consent =
      raw.intent === "activate"
        ? createConsentSchema.safeParse({ kind: "processing", legalBasis: raw.consentLegalBasis, scope: raw.consentScope, evidence: raw.consentEvidence, expiresAt: raw.consentExpiresAt })
        : null;
    if (!parsed.success || (consent && !consent.success)) {
      const fieldErrors: Record<string, string[] | undefined> = parsed.success ? {} : { ...z.flattenError(parsed.error).fieldErrors };
      if (consent && !consent.success) {
        for (const [k, v] of Object.entries(z.flattenError(consent.error).fieldErrors)) fieldErrors[CONSENT_FIELD[k] ?? k] = v as string[] | undefined;
      }
      return { ok: false, error: msg("errors.invalidFields"), fieldErrors };
    }
    const resume = formData.get("resumeFile");
    const { data, error } = await ctx.db
      .from("candidates")
      .insert({
        ...toRow(parsed.data),
        legal_basis: consent?.data?.legalBasis ?? parsed.data.legalBasis ?? "consent",
        organization_id: ctx.organizationId,
        owner_id: ctx.userId,
        created_by: ctx.userId,
        source: parsed.data.source,
        status: "draft",
        last_reviewed_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error) return toActionError(error);

    const flags = new URLSearchParams({ created: "1" });
    if (resume instanceof File && resume.size > 0 && ALLOWED_DOC_TYPES[resume.type as keyof typeof ALLOWED_DOC_TYPES]) {
      const r = await rateLimit(ctx.db, "candidate.upload", 30, 3600)
        .then(() => storeDocument(ctx, data.id, resume))
        .catch(() => ({ ok: false }) as const);
      if (!r.ok) flags.set("resume", "failed");
    }
    if (consent?.data) {
      const c = await insertConsent(ctx, { ...consent.data, candidateId: data.id, jobId: undefined });
      const s = c.ok ? await applyStatus(ctx, data.id, "active_for_matching") : c;
      flags.set("matching", s.ok ? "1" : "failed");
      revalidatePath(`/workspace/${orgSlug}/opportunities`, "layout");
    }
    revalidatePath(`/workspace/${orgSlug}/candidates`);
    redirect(`/workspace/${orgSlug}/candidates/${data.id}?${flags}`);
  });
}

export async function updateCandidate(orgSlug: string, candidateId: string, _: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    parse(id, candidateId);
    const parsed = candidateFormSchema.safeParse(formToObject(formData, ["workArrangements"]));
    if (!parsed.success) return fromZodError(parsed.error);
    const row = toRow(parsed.data);
    const { data, error } = await ctx.db
      .from("candidates")
      .update({ ...row, privacy_notice_given_at: row.privacy_notice_given_at ?? undefined, last_reviewed_at: new Date().toISOString() })
      .eq("id", candidateId)
      .eq("organization_id", ctx.organizationId)
      .select("id");
    if (error) return toActionError(error);
    if (!data?.length) return { ok: false, error: msg("candidates.errors.notFound") };
    revalidatePath(`/workspace/${orgSlug}/candidates/${candidateId}`);
    redirect(`/workspace/${orgSlug}/candidates/${candidateId}?updated=1`);
  });
}

export async function setCandidateStatus(orgSlug: string, input: { candidateId: string; status: string }): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    const parsed = statusSchema.safeParse(input);
    if (!parsed.success) return fromZodError(parsed.error);
    const r = await applyStatus(ctx, parsed.data.candidateId, parsed.data.status);
    if (!r.ok) return r;
    revalidatePath(`/workspace/${orgSlug}/candidates/${parsed.data.candidateId}`);
    revalidatePath(`/workspace/${orgSlug}/candidates`);
    return {
      ok: true,
      message: parsed.data.status === "active_for_matching" ? msg("candidates.success.activated") : msg("candidates.success.statusUpdated"),
    };
  });
}

/** Status change with its precondition: matching needs an active matching authorization. Caller has checked the permission. */
async function applyStatus(ctx: RequestContext, candidateId: string, status: (typeof statusSchema.shape.status.options)[number]): Promise<ActionResult> {
  if (status === "active_for_matching") {
    const { count } = await ctx.db
      .from("candidate_consents")
      .select("id", { count: "exact", head: true })
      .eq("candidate_id", candidateId)
      .eq("organization_id", ctx.organizationId)
      .eq("kind", "processing")
      .is("revoked_at", null);
    if (!count) {
      return { ok: false, error: msg("candidates.errors.permissionRequired") };
    }
  }
  const { data, error } = await ctx.db
    .from("candidates")
    .update({ status })
    .eq("id", candidateId)
    .eq("organization_id", ctx.organizationId)
    .select("id");
  if (error) return toActionError(error);
  if (!data?.length) return { ok: false, error: msg("candidates.errors.notFound") };
  return { ok: true };
}

export async function recordConsent(orgSlug: string, _: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    const parsed = consentSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fromZodError(parsed.error);
    const r = await insertConsent(ctx, parsed.data);
    if (!r.ok) return r;
    revalidatePath(`/workspace/${orgSlug}/candidates/${parsed.data.candidateId}`);
    revalidatePath(`/workspace/${orgSlug}/opportunities`, "layout");
    return { ok: true, message: msg("candidates.success.consentRecorded") };
  });
}

/** Inserts an already-validated consent record. Caller has checked the permission. */
async function insertConsent(ctx: RequestContext, v: z.output<typeof consentSchema>): Promise<ActionResult> {
  if (v.kind === "job_sharing" && !v.jobId) return { ok: false, error: msg("candidates.errors.selectJob") };
  const { error } = await ctx.db.from("candidate_consents").insert({
    organization_id: ctx.organizationId,
    candidate_id: v.candidateId,
    kind: v.kind,
    job_id: v.kind === "job_sharing" ? v.jobId : null,
    legal_basis: v.legalBasis,
    scope: v.scope,
    evidence: v.evidence,
    expires_at: v.expiresAt,
    recorded_by: ctx.userId,
  });
  if (error) return toActionError(error);
  return { ok: true };
}

export async function revokeConsent(orgSlug: string, input: { consentId: string; reason: string }): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    const { consentId, reason } = parse(z.object({ consentId: id, reason: text(3, 500, msg("candidates.errors.revokeReason")) }), input);
    const { data, error } = await ctx.db
      .from("candidate_consents")
      .update({ revoked_at: new Date().toISOString(), revoked_reason: reason })
      .eq("id", consentId)
      .eq("organization_id", ctx.organizationId)
      .is("revoked_at", null)
      .select("candidate_id");
    if (error) return toActionError(error);
    if (!data?.length) return { ok: false, error: msg("candidates.errors.consentNotFound") };
    revalidatePath(`/workspace/${orgSlug}/candidates/${data[0].candidate_id}`);
    return { ok: true, message: msg("candidates.success.consentRevoked") };
  });
}

export async function uploadDocument(orgSlug: string, candidateId: string, _: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    parse(id, candidateId);
    await rateLimit(ctx.db, "candidate.upload", 30, 3600);
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: msg("candidates.errors.chooseFile") };
    // Confirm the candidate belongs to this tenant (RLS also enforces this).
    const { data: cand } = await ctx.db.from("candidates").select("id").eq("id", candidateId).eq("organization_id", ctx.organizationId).maybeSingle();
    if (!cand) return { ok: false, error: msg("candidates.errors.notFound") };
    const r = await storeDocument(ctx, candidateId, file);
    if (!r.ok) return r;
    revalidatePath(`/workspace/${orgSlug}/candidates/${candidateId}`);
    return { ok: true, message: msg("candidates.success.uploaded") };
  });
}

/** Checks type and size, stores the file and records it. Caller has checked the permission and the candidate's tenant. */
async function storeDocument(ctx: RequestContext, candidateId: string, file: File): Promise<ActionResult> {
  const ext = ALLOWED_DOC_TYPES[file.type as keyof typeof ALLOWED_DOC_TYPES];
  if (!ext) return { ok: false, error: msg("candidates.errors.fileType") };
  if (file.size > MAX_DOC_BYTES) return { ok: false, error: msg("candidates.errors.fileSize") };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const path = `${ctx.organizationId}/${candidateId}/${randomUUID()}.${ext}`;
  const { error: upErr } = await ctx.db.storage.from("candidate-documents").upload(path, bytes, { contentType: file.type, upsert: false });
  if (upErr) return toActionError(upErr);
  const safeName = file.name.replace(/[^\w.\- ()]/g, "_").slice(0, 160);
  const { error } = await ctx.db.from("candidate_documents").insert({
    organization_id: ctx.organizationId,
    candidate_id: candidateId,
    storage_path: path,
    file_name: safeName,
    mime_type: file.type,
    size_bytes: file.size,
    sha256,
    uploaded_by: ctx.userId,
  });
  if (error) return toActionError(error);
  return { ok: true };
}

/** Issues a 60-second signed URL only after confirming tenant access through RLS. */
export async function getDocumentUrl(orgSlug: string, documentId: string): Promise<ActionResult<{ url: string }>> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:read");
    parse(id, documentId);
    await rateLimit(ctx.db, "document.url", 120, 600);
    const { data: doc } = await ctx.db
      .from("candidate_documents")
      .select("id, storage_path, candidate_id, scan_status")
      .eq("id", documentId)
      .eq("organization_id", ctx.organizationId)
      .maybeSingle();
    if (!doc) return { ok: false, error: msg("candidates.errors.documentNotFound") };
    if (doc.scan_status === "rejected") return { ok: false, error: msg("candidates.errors.scanRejected") };
    const { error: auditErr } = await ctx.db.rpc("audit_document_access", { p_document: doc.id });
    if (auditErr) return toActionError(auditErr);
    const { data, error } = await ctx.db.storage.from("candidate-documents").createSignedUrl(doc.storage_path, 60, { download: true });
    if (error || !data) return toActionError(error);
    return { ok: true, data: { url: data.signedUrl } };
  });
}

export async function deleteDocument(orgSlug: string, documentId: string): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    parse(id, documentId);
    const { data, error } = await ctx.db
      .from("candidate_documents")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", documentId)
      .eq("organization_id", ctx.organizationId)
      .select("candidate_id, storage_path");
    if (error) return toActionError(error);
    if (!data?.length) return { ok: false, error: msg("candidates.errors.documentNotFound") };
    // Physically remove the object (service role; tenant ownership verified above).
    await createAdminClient().storage.from("candidate-documents").remove([data[0].storage_path]);
    revalidatePath(`/workspace/${orgSlug}/candidates/${data[0].candidate_id}`);
    return { ok: true, message: msg("candidates.success.documentDeleted") };
  });
}

export async function anonymizeCandidate(orgSlug: string, input: { candidateId: string; reason: string }): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:anonymize");
    const v = parse(z.object({ candidateId: id, reason: text(5, 500, msg("candidates.errors.anonymizeReason")) }), input);
    // Remove the photo file first; the RPC clears the path along with the other personal fields.
    const { data: cand } = await ctx.db.from("candidates").select("photo_path").eq("id", v.candidateId).eq("organization_id", ctx.organizationId).maybeSingle();
    if (cand?.photo_path) await ctx.db.storage.from("candidate-photos").remove([cand.photo_path]);
    const { error } = await ctx.db.rpc("anonymize_candidate", { p_candidate: v.candidateId, p_reason: v.reason });
    if (error) return toActionError(error);
    revalidatePath(`/workspace/${orgSlug}/candidates`);
    redirect(`/workspace/${orgSlug}/candidates?anonymized=1`);
  });
}

/** Sets or replaces the candidate's photo (JPEG, PNG or WebP, up to 2 MB). The old file is deleted. */
export async function uploadCandidatePhoto(orgSlug: string, candidateId: string, _: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    parse(id, candidateId);
    await rateLimit(ctx.db, "candidate.photo", 30, 3600);
    const file = formData.get("photo");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: msg("candidates.errors.chooseFile") };
    const ext = ALLOWED_PHOTO_TYPES[file.type as keyof typeof ALLOWED_PHOTO_TYPES];
    if (!ext) return { ok: false, error: msg("candidates.errors.photoType") };
    if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: msg("candidates.errors.photoSize") };

    const { data: cand } = await ctx.db.from("candidates").select("id, photo_path").eq("id", candidateId).eq("organization_id", ctx.organizationId).maybeSingle();
    if (!cand) return { ok: false, error: msg("candidates.errors.notFound") };

    const path = `${ctx.organizationId}/${candidateId}/${randomUUID()}.${ext}`;
    const { error: upErr } = await ctx.db.storage.from("candidate-photos").upload(path, new Uint8Array(await file.arrayBuffer()), { contentType: file.type, upsert: false });
    if (upErr) return toActionError(upErr);
    const { error } = await ctx.db.from("candidates").update({ photo_path: path }).eq("id", candidateId).eq("organization_id", ctx.organizationId);
    if (error) {
      await ctx.db.storage.from("candidate-photos").remove([path]);
      return toActionError(error);
    }
    if (cand.photo_path) await ctx.db.storage.from("candidate-photos").remove([cand.photo_path]);
    revalidatePath(`/workspace/${orgSlug}/candidates/${candidateId}`);
    return { ok: true, message: msg("candidates.success.photoUpdated") };
  });
}

export async function removeCandidatePhoto(orgSlug: string, candidateId: string): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    parse(id, candidateId);
    const { data: cand } = await ctx.db.from("candidates").select("photo_path").eq("id", candidateId).eq("organization_id", ctx.organizationId).maybeSingle();
    if (!cand?.photo_path) return { ok: true };
    const { error } = await ctx.db.from("candidates").update({ photo_path: null }).eq("id", candidateId).eq("organization_id", ctx.organizationId);
    if (error) return toActionError(error);
    await ctx.db.storage.from("candidate-photos").remove([cand.photo_path]);
    revalidatePath(`/workspace/${orgSlug}/candidates/${candidateId}`);
    return { ok: true, message: msg("candidates.success.photoRemoved") };
  });
}
