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
import { ALLOWED_DOC_TYPES, ALLOWED_PHOTO_TYPES, MAX_DOC_BYTES, MAX_PHOTO_BYTES, authorizationSchema, candidateFormSchema, statusSchema, type CandidateFormValues } from "./schemas";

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

/**
 * Replaces the candidate's work history with the posted one. `undefined` (field not posted) leaves it alone.
 * Caller has checked the permission and the candidate's tenant (the table's guard trigger checks it again).
 */
async function replaceExperiences(ctx: RequestContext, candidateId: string, rows: CandidateFormValues["experiences"]): Promise<ActionResult> {
  if (rows === undefined) return { ok: true };
  const del = await ctx.db.from("candidate_experiences").delete().eq("candidate_id", candidateId).eq("organization_id", ctx.organizationId);
  if (del.error) return toActionError(del.error);
  if (!rows.length) return { ok: true };
  const { error } = await ctx.db.from("candidate_experiences").insert(
    rows.map((e) => ({
      organization_id: ctx.organizationId,
      candidate_id: candidateId,
      title: e.title,
      company: e.company,
      start_date: e.startDate,
      end_date: e.endDate,
      description: e.description,
    })),
  );
  if (error) return toActionError(error);
  return { ok: true };
}

/**
 * Creates the candidate. The recruiter must confirm they have the candidate's authorization; that
 * confirmation is stored with who gave it and when. Optionally, in the same submit:
 * - `resumeFile`: the resume used to pre-fill the form is kept as a candidate document;
 * - `intent=activate`: turns matching on.
 * The candidate is saved first; a failed attachment or activation is reported on the detail page, not lost.
 */
export async function createCandidate(orgSlug: string, _: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    const raw = formToObject(formData, ["workArrangements"]);
    const parsed = candidateFormSchema.safeParse(raw);
    const authorized = authorizationSchema.safeParse(raw);
    if (!parsed.success || !authorized.success) {
      const fieldErrors: Record<string, string[] | undefined> = {
        ...(parsed.success ? {} : z.flattenError(parsed.error).fieldErrors),
        ...(authorized.success ? {} : z.flattenError(authorized.error).fieldErrors),
      };
      return { ok: false, error: msg("errors.invalidFields"), fieldErrors };
    }
    const resume = formData.get("resumeFile");
    const { data, error } = await ctx.db
      .from("candidates")
      .insert({
        ...toRow(parsed.data),
        legal_basis: parsed.data.legalBasis ?? "consent",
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
    if (parsed.data.experiences?.length) {
      const x = await replaceExperiences(ctx, data.id, parsed.data.experiences);
      if (!x.ok) flags.set("experience", "failed");
    }
    if (resume instanceof File && resume.size > 0 && ALLOWED_DOC_TYPES[resume.type as keyof typeof ALLOWED_DOC_TYPES]) {
      const r = await rateLimit(ctx.db, "candidate.upload", 30, 3600)
        .then(() => storeDocument(ctx, data.id, resume))
        .catch((e: unknown) => {
          console.error(JSON.stringify({ evt: "candidate.resume_attach_failed", message: e instanceof Error ? e.message : String(e) }));
          return { ok: false } as const;
        });
      if (!r.ok) flags.set("resume", "failed");
    }
    // If this write fails on a plain save, turning matching on later asks for the confirmation again.
    const c = await recordAuthorization(ctx, data.id);
    if (raw.intent === "activate") {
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
    const x = await replaceExperiences(ctx, candidateId, parsed.data.experiences);
    if (!x.ok) return x;
    revalidatePath(`/workspace/${orgSlug}/candidates/${candidateId}`);
    redirect(`/workspace/${orgSlug}/candidates/${candidateId}?updated=1`);
  });
}

/** Columns each profile section may change. A section save writes these and nothing else. */
const SECTION_COLUMNS = {
  contact: ["full_name", "headline", "email", "phone", "linkedin_url", "postal_code", "location_city", "location_region", "location_country"],
  about: ["summary"],
  matching: ["skills", "seniority", "years_experience", "languages", "work_arrangements"],
  experience: [],
  pay: ["salary_expectation_min", "salary_expectation_max", "salary_currency", "available_from"],
  mobility: ["open_to_relocation", "relocation_scope", "relocation_destinations", "travel_availability", "has_passport", "passport_countries", "work_authorization"],
  notes: ["notes", "source_detail", "privacy_notice_given_at"],
} as const satisfies Record<string, (keyof ReturnType<typeof toRow>)[]>;
export type CandidateSection = keyof typeof SECTION_COLUMNS;
const sectionSchema = z.enum(Object.keys(SECTION_COLUMNS) as [CandidateSection, ...CandidateSection[]]);

/**
 * Saves one section of the profile in place. The posted fields go through the full form schema (the
 * name and country are filled from the stored row when the section doesn't post them), then only
 * that section's columns are written, so the rest of the record is never touched.
 */
export async function updateCandidateSection(orgSlug: string, candidateId: string, section: CandidateSection, _: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    parse(id, candidateId);
    parse(sectionSchema, section);
    const { data: cur, error: readError } = await ctx.db
      .from("candidates")
      .select("full_name, location_country, privacy_notice_given_at, status")
      .eq("id", candidateId)
      .eq("organization_id", ctx.organizationId)
      .maybeSingle();
    if (readError) return toActionError(readError);
    if (!cur || cur.status === "deleted") return { ok: false, error: msg("candidates.errors.notFound") };

    const raw = formToObject(formData, ["workArrangements"]);
    const parsed = candidateFormSchema.safeParse({ fullName: cur.full_name, locationCountry: cur.location_country ?? "", ...raw });
    if (!parsed.success) return fromZodError(parsed.error);

    const row = toRow(parsed.data);
    const patch: Record<string, unknown> = Object.fromEntries(SECTION_COLUMNS[section].map((k) => [k, row[k]]));
    // The notice date records when it was first given: ticking it again keeps that date, unticking keeps the record.
    if (section === "notes") patch.privacy_notice_given_at = cur.privacy_notice_given_at ?? row.privacy_notice_given_at ?? undefined;

    const { error } = await ctx.db
      .from("candidates")
      .update({ ...patch, last_reviewed_at: new Date().toISOString() })
      .eq("id", candidateId)
      .eq("organization_id", ctx.organizationId);
    if (error) return toActionError(error);
    if (section === "experience") {
      const x = await replaceExperiences(ctx, candidateId, parsed.data.experiences ?? []);
      if (!x.ok) return x;
    }
    revalidatePath(`/workspace/${orgSlug}/candidates/${candidateId}`);
    return { ok: true, message: msg("candidates.detail.updated") };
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

/**
 * "Turn on matching" from the profile banner for a candidate without a confirmed authorization
 * (imports): the modal posts the confirmation checkbox, which is stored, then matching turns on.
 */
export async function authorizeAndActivate(orgSlug: string, _: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const ctx = await getRequestContext(orgSlug);
    assertCan(ctx, "candidates:write");
    const parsed = authorizationSchema.extend({ candidateId: id }).safeParse(formToObject(formData));
    if (!parsed.success) return fromZodError(parsed.error);
    const c = await recordAuthorization(ctx, parsed.data.candidateId);
    if (!c.ok) return c;
    const s = await applyStatus(ctx, parsed.data.candidateId, "active_for_matching");
    revalidatePath(`/workspace/${orgSlug}/candidates/${parsed.data.candidateId}`);
    revalidatePath(`/workspace/${orgSlug}/candidates`);
    revalidatePath(`/workspace/${orgSlug}/opportunities`, "layout");
    if (!s.ok) return s;
    return { ok: true, message: msg("candidates.setup.toast.active_for_matching") };
  });
}

/** Stores the recruiter's confirmation (who, when) as the candidate's matching authorization. Caller has checked the permission and the checkbox. */
async function recordAuthorization(ctx: RequestContext, candidateId: string): Promise<ActionResult> {
  const { error } = await ctx.db.from("candidate_consents").insert({
    organization_id: ctx.organizationId,
    candidate_id: candidateId,
    kind: "processing",
    legal_basis: "consent",
    scope: "Store profile and match against partner job openings for recruitment purposes",
    evidence: "Recruiter confirmed having the candidate's authorization (checkbox).",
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

/** A network-level failure ("fetch failed": the request never reached Storage), as opposed to an answer from it. */
const isNetworkError = (e: { message?: string; statusCode?: string | number; status?: number } | null) =>
  !!e && !e.statusCode && !e.status && /fetch failed|network|socket|ECONNRESET|ETIMEDOUT|other side closed/i.test(e.message ?? "");

/** Uploads, retrying twice when the request didn't get through. Returns the last error, or null. */
async function uploadWithRetry(ctx: RequestContext, path: string, bytes: Uint8Array, contentType: string) {
  let last: ({ message: string } & Record<string, unknown>) | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const { error } = await ctx.db.storage.from("candidate-documents").upload(path, bytes, { contentType, upsert: false });
    if (!error) return null;
    last = error as unknown as { message: string } & Record<string, unknown>;
    const original = (last.originalError ?? null) as { cause?: unknown } | null;
    console.error(JSON.stringify({ evt: "candidate.document_upload_failed", attempt, size: bytes.length, message: last.message, cause: String(original?.cause ?? "") }));
    if (!isNetworkError(last as Parameters<typeof isNetworkError>[0])) break;
    await new Promise((r) => setTimeout(r, 400 * attempt));
  }
  return last;
}

/** Checks type and size, stores the file and records it. Caller has checked the permission and the candidate's tenant. */
async function storeDocument(ctx: RequestContext, candidateId: string, file: File): Promise<ActionResult> {
  const ext = ALLOWED_DOC_TYPES[file.type as keyof typeof ALLOWED_DOC_TYPES];
  if (!ext) return { ok: false, error: msg("candidates.errors.fileType") };
  if (file.size > MAX_DOC_BYTES) return { ok: false, error: msg("candidates.errors.fileSize") };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const path = `${ctx.organizationId}/${candidateId}/${randomUUID()}.${ext}`;
  const upErr = await uploadWithRetry(ctx, path, bytes, file.type);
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
