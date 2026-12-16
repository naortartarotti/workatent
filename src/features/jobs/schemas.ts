import { z } from "zod";
import { msg } from "@/i18n/translate";
import { normalizeSkills } from "@/features/matching/domain/skills";
import { SENIORITY_VALUES, ARRANGEMENT_VALUES } from "@/features/candidates/schemas";
import { parseMajorToMinor } from "@/lib/money/format";
import { clientKey } from "@/lib/client-key";
import { MAX_REFERRAL_FEE_MINOR, REFERRAL_FEE_CURRENCIES, REFERRAL_FEE_TERMS_MAX, type ReferralFee } from "@/lib/money/referral-fee";

const list = z
  .string()
  .optional()
  .transform((s) => normalizeSkills((s ?? "").split(",")).slice(0, 40));
const bool = z.string().optional().transform((v) => v === "on");
const optMoney = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (!v || !v.trim()) return null;
    const n = Number(v.replace(/[,\s]/g, ""));
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: "custom", message: msg("jobs.validation.positiveAmount") });
      return z.NEVER;
    }
    return n;
  });

/**
 * The job form, including the referral fee block (referral-fee-pivot BR-2). The block is read only while
 * `acceptsExternalReferrals` is on; then it must be complete and the job permanent with a real client name.
 * Output `referralFee` is in database units (minor units) or null when the job isn't opened to partners.
 *
 * Fee fields (FormData names): referralFee (major units, e.g. "5000" or "5,000.50"), referralFeeCurrency
 * (CAD | USD | EUR | GBP | BRL), referralFeeTerms (optional free text, ≤ 500 characters).
 */
export const jobFormSchema = z
  .object({
    title: z.string().trim().min(2, msg("jobs.validation.titleRequired")).max(160),
    clientName: z.string().trim().max(160).optional().transform((v) => v || null),
    clientConfidential: bool,
    description: z.string().trim().max(20000).default(""),
    requiredSkills: list,
    preferredSkills: list,
    seniority: z.enum(SENIORITY_VALUES).optional().or(z.literal("")).transform((v) => v || null),
    minYearsExperience: optMoney.refine((v) => v === null || v <= 70, msg("jobs.validation.maxYears")),
    workArrangement: z.enum(ARRANGEMENT_VALUES),
    locationCity: z.string().trim().max(100).optional().transform((v) => v || null),
    locationRegion: z.string().trim().max(100).optional().transform((v) => v || null),
    locationCountry: z
      .string()
      .trim()
      .toUpperCase()
      .optional()
      .refine((v) => !v || /^[A-Z]{2}$/.test(v), msg("jobs.validation.countryCode"))
      .transform((v) => v || null),
    languages: list,
    travelRequirement: z.enum(["none", "occasional", "frequent"]).optional().or(z.literal("")).transform((v) => v || null),
    visaSponsorship: bool,
    relocationSupport: bool,
    contractType: z.enum(["permanent", "contract", "temporary", "contract_to_hire"]),
    salaryMin: optMoney,
    salaryMax: optMoney,
    salaryCurrency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default("CAD"),
    acceptsExternalReferrals: bool,
    shareDescription: bool,
    shareSalary: bool,
    shareLocation: bool,
    status: z.enum(["draft", "active"]).default("draft"),
    // Referral fee block (raw strings; validated below only when the job is opened to partners)
    referralFee: z.string().trim().max(40).optional().transform((v) => v || null),
    referralFeeCurrency: z.string().trim().toUpperCase().max(3).optional().transform((v) => v || null),
    referralFeeTerms: z.string().trim().max(REFERRAL_FEE_TERMS_MAX, msg("jobs.validation.referralFeeTermsTooLong")).optional().transform((v) => v || null),
  })
  .refine((v) => v.salaryMin === null || v.salaryMax === null || v.salaryMin <= v.salaryMax, { path: ["salaryMax"], message: msg("jobs.validation.salaryRange") })
  .refine((v) => v.clientConfidential || v.clientName, { path: ["clientName"], message: msg("jobs.validation.clientRequired") })
  .transform((v, ctx) => {
    const { referralFee, referralFeeCurrency, referralFeeTerms, ...job } = v;
    if (!v.acceptsExternalReferrals) return { ...job, referralFee: null as ReferralFee | null };

    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    // N3 BR-1: a real client name (a client key) to open the job to partners, even with "Hide client" on.
    if (clientKey(v.clientName) === null) issue("clientName", msg("jobs.validation.clientRequiredForPartners"));
    if (v.contractType !== "permanent") issue("contractType", msg("jobs.validation.permanentForReferrals"));

    const currency = (REFERRAL_FEE_CURRENCIES as readonly string[]).includes(referralFeeCurrency ?? "") ? referralFeeCurrency! : null;
    if (!currency) issue("referralFeeCurrency", msg("jobs.validation.referralFeeCurrency"));
    const feeMinor = referralFee ? parseMajorToMinor(referralFee, currency ?? "CAD") : null;
    if (!feeMinor || feeMinor <= 0 || feeMinor > MAX_REFERRAL_FEE_MINOR) issue("referralFee", msg("jobs.validation.referralFeeRequired"));

    return { ...job, referralFee: { feeMinor: feeMinor ?? 0, currency: currency ?? "CAD", terms: referralFeeTerms } as ReferralFee | null };
  });

export type JobFormValues = z.infer<typeof jobFormSchema>;

export const jobStatusSchema = z.object({ jobId: z.uuid(), status: z.enum(["draft", "active", "paused", "closed", "filled", "cancelled"]) });
