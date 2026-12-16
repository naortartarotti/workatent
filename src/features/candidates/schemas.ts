import { z } from "zod";
import { normalizeSkills } from "@/features/matching/domain/skills";
import { msg } from "@/i18n/translate";
import { normalizePhone } from "@/lib/phone";

const tooLong = (max: number) => msg("candidates.validation.tooLong", { max });
const invalidOption = msg("candidates.validation.invalidOption");

const list = z
  .string()
  .optional()
  .transform((s) => normalizeSkills((s ?? "").split(",")).slice(0, 60));
const plainList = z
  .string()
  .optional()
  .transform((s) => [...new Set((s ?? "").split(",").map((x) => x.trim()).filter(Boolean))].slice(0, 30));
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, tooLong(max))
    .optional()
    .transform((v) => (v ? v : null));
const optNumber = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (!v || v.trim() === "") return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: "custom", message: msg("candidates.validation.positiveNumber") });
      return z.NEVER;
    }
    return n;
  });

/** Comma-separated ISO 3166-1 alpha-2 codes ("CA, PT") → unique upper-case codes. */
const countryList = (max: number) =>
  z
    .string()
    .optional()
    .transform((s) => [...new Set((s ?? "").split(",").map((x) => x.trim().toUpperCase()).filter(Boolean))])
    .refine((xs) => xs.every((x) => /^[A-Z]{2}$/.test(x)), msg("candidates.validation.countryCode"))
    .transform((xs) => xs.slice(0, max));

export const TRAVEL_VALUES = ["none", "occasional", "frequent"] as const;
export const RELOCATION_VALUES = ["none", "region", "country", "international"] as const;

export const SENIORITY_VALUES = ["intern", "junior", "mid", "senior", "lead", "principal", "executive"] as const;
export const ARRANGEMENT_VALUES = ["remote", "hybrid", "onsite"] as const;

/** One role on the candidate's work history, as the form and the resume import carry it (months as "YYYY-MM"). */
export type ExperienceDraft = { title: string; company: string; startDate: string; endDate: string; description: string };
export const MAX_EXPERIENCES = 30;

/** "YYYY-MM" or "YYYY-MM-DD" → first day of that month (the table stores dates). */
const monthDate = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || /^\d{4}-(0[1-9]|1[0-2])(-\d{2})?$/.test(v), msg("candidates.validation.monthDate"))
  .transform((v) => (v ? `${v.slice(0, 7)}-01` : null));

const experienceSchema = z
  .object({
    title: z.string().trim().min(1, msg("candidates.validation.experienceTitle")).max(200, tooLong(200)),
    company: optText(200),
    startDate: monthDate,
    endDate: monthDate,
    description: optText(4000),
  })
  .refine((e) => !e.startDate || !e.endDate || e.startDate <= e.endDate, msg("candidates.validation.experienceDates"));

/** Posted as JSON in one hidden field. Absent → leave the stored history alone; "[]" → clear it. */
const experiences = z.preprocess(
  (v) => {
    if (typeof v !== "string" || !v.trim()) return undefined;
    try {
      return JSON.parse(v);
    } catch {
      return null;
    }
  },
  z.array(experienceSchema, msg("candidates.validation.invalidOption")).max(MAX_EXPERIENCES).optional(),
);

export const candidateFormSchema = z
  .object({
    fullName: z.string().trim().min(1, msg("candidates.validation.nameRequired")).max(160, tooLong(160)),
    email: z.union([z.literal(""), z.email(msg("candidates.validation.emailInvalid"))]).optional().transform((v) => (v ? v.toLowerCase() : null)),
    phone: optText(40),
    headline: optText(200),
    summary: optText(5000),
    locationCity: optText(100),
    locationRegion: optText(100),
    locationCountry: z
      .string()
      .trim()
      .toUpperCase()
      .optional()
      .refine((v) => !v || /^[A-Z]{2}$/.test(v), msg("candidates.validation.countryCode"))
      .transform((v) => v || null),
    openToRelocation: z.string().optional().transform((v) => v === "on"),
    linkedinUrl: z
      .string()
      .trim()
      .max(300, tooLong(300))
      .optional()
      .refine((v) => !v || /^https:\/\/([a-z0-9-]+\.)?linkedin\.com\//i.test(v), msg("candidates.validation.linkedin"))
      .transform((v) => v || null),
    postalCode: optText(20),
    travelAvailability: z.enum(TRAVEL_VALUES, invalidOption).optional().or(z.literal("")).transform((v) => v || null),
    relocationScope: z.enum(RELOCATION_VALUES, invalidOption).optional().or(z.literal("")).transform((v) => v || null),
    relocationDestinations: countryList(30),
    hasPassport: z.enum(["yes", "no"], invalidOption).optional().or(z.literal("")).transform((v) => (v === "yes" ? true : v === "no" ? false : null)),
    passportCountries: countryList(10),
    workAuthorization: countryList(30),
    workArrangements: z.array(z.enum(ARRANGEMENT_VALUES, invalidOption)).default([]),
    seniority: z.enum(SENIORITY_VALUES, invalidOption).optional().or(z.literal("")).transform((v) => v || null),
    experiences,
    yearsExperience: optNumber.refine((v) => v === null || v <= 70, msg("candidates.validation.maxYears")),
    skills: list,
    languages: list,
    tags: plainList,
    salaryMin: optNumber,
    salaryMax: optNumber,
    salaryCurrency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, msg("candidates.validation.currency")).default("CAD"),
    availableFrom: z.string().optional().transform((v) => v || null),
    notes: optText(10000),
    source: z.enum(["manual", "csv_import", "resume_upload", "referral", "other"]).default("manual"),
    sourceDetail: optText(200),
    // Not on the candidate form any more (always consent for new candidates). Optional so an edit never resets it.
    legalBasis: z.enum(["consent", "contract", "legitimate_interest", "other_documented"]).optional(),
    privacyNoticeGiven: z.string().optional().transform((v) => v === "on"),
  })
  .refine((v) => v.salaryMin === null || v.salaryMax === null || v.salaryMin <= v.salaryMax, {
    path: ["salaryMax"],
    message: msg("candidates.validation.salaryOrder"),
  })
  // Phones are stored in E.164 ("+15145551234"); a number without "+" is read in the candidate's country.
  .transform((v, ctx) => {
    const phone = normalizePhone(v.phone, v.locationCountry);
    if (phone === false) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: msg("candidates.validation.phone") });
      return z.NEVER;
    }
    return { ...v, phone };
  });
export type CandidateFormValues = z.infer<typeof candidateFormSchema>;

/** The one checkbox that replaces the authorization form: the recruiter confirms they have the candidate's authorization. */
export const authorizationSchema = z.object({
  authorizationConfirmed: z.literal("on", { error: msg("candidates.validation.authorization") }),
});

export const statusSchema = z.object({
  candidateId: z.uuid(),
  status: z.enum(["draft", "active_for_matching", "unavailable", "archived"]),
});

export const ALLOWED_DOC_TYPES = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
} as const;
export const MAX_DOC_BYTES = 10 * 1024 * 1024;

export const ALLOWED_PHOTO_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
