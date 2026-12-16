import "server-only";
import { z } from "zod";
import { normalizeSkills } from "@/features/matching/domain/skills";
import { findSkills } from "@/features/jobs/import/vocab";
import { cleanText } from "@/features/jobs/import/extract";
import { normalizePhone } from "@/lib/phone";
import { structured, untrusted, UNTRUSTED_RULES, type AiFile } from "@/server/integrations/openai";
import { ARRANGEMENT_VALUES, MAX_EXPERIENCES, SENIORITY_VALUES, type ExperienceDraft } from "./schemas";

/** Form fields a resume can seed. Strings, like the form's own defaults. */
export type ResumeDraft = Partial<{
  fullName: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  headline: string;
  summary: string;
  locationCity: string;
  locationRegion: string;
  locationCountry: string;
  workArrangements: string[];
  seniority: string;
  yearsExperience: string;
  skills: string;
  languages: string;
  source: string;
  experiences: ExperienceDraft[];
}>;

const aiResumeSchema = z.object({
  fullName: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  linkedinUrl: z.string().nullable(),
  headline: z.string().nullable(),
  summary: z.string().nullable(),
  locationCity: z.string().nullable(),
  locationRegion: z.string().nullable(),
  locationCountry: z.string().nullable(),
  workArrangements: z.array(z.enum(ARRANGEMENT_VALUES)),
  seniority: z.enum(SENIORITY_VALUES).nullable(),
  yearsExperience: z.number().nullable(),
  skills: z.array(z.string()),
  languages: z.array(z.string()),
  experiences: z.array(
    z.object({
      title: z.string(),
      company: z.string().nullable(),
      startDate: z.string().nullable(),
      endDate: z.string().nullable(),
      description: z.string().nullable(),
    }),
  ),
});

const SYSTEM = `You read resumes / CVs for a recruiting platform and fill the candidate's profile form.
${UNTRUSTED_RULES}

Field rules:
- fullName, email, phone: exactly as written. phone keeps the international prefix if present.
- linkedinUrl: the LinkedIn profile link or handle exactly as written ("linkedin.com/in/jane-doe", "/jane-doe").
- headline: current or most recent role in a short line, e.g. "Senior Backend Engineer · Fintech". Max 120 chars.
- summary: 2–4 factual sentences about experience and strengths, in the resume's language. No praise, no adjectives
  the resume doesn't support. Never mention age, gender, nationality, religion, marital status, health or photo.
- location*: where the candidate lives now. locationCountry: ISO 3166-1 alpha-2. locationRegion: province/state code when it has one.
- workArrangements: only if the resume states a preference (remote / hybrid / onsite). Otherwise [].
- seniority: intern | junior | mid | senior | lead | principal | executive, from the most recent role's title and scope.
- yearsExperience: total professional years, computed from the dated roles (overlaps counted once, round down,
  internships count half). null if roles have no dates.
- skills: concrete, matchable skills, tools, technologies, methods and certifications the resume shows,
  lowercase short canonical names ("typescript", "react", "postgresql", "aws", "financial modeling", "cpa"). No soft skills. Max 40, most relevant first.
- languages: spoken languages, lowercase English names ("english", "french", "portuguese").
- experiences: every professional role on the resume, most recent first (max 20). title and company exactly as written.
  startDate / endDate: "YYYY-MM" ("YYYY-01" when only the year is given); endDate null when the role is current or has no end date;
  null when the resume gives no date. description: 1–3 factual sentences on scope and results, in the resume's language, max 600 chars; null if nothing is said.
  Education, volunteering and side projects are not roles unless presented as work experience.`;

const clip = (s: string | null, max: number) => {
  const v = s?.trim();
  return v ? v.slice(0, max) : undefined;
};

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const month = (s: string | null) => {
  const v = s?.trim().slice(0, 7);
  return v && MONTH.test(v) ? v : "";
};

function toExperiences(rows: z.infer<typeof aiResumeSchema>["experiences"]): ExperienceDraft[] | undefined {
  const out = rows
    .map((e) => {
      const startDate = month(e.startDate);
      let endDate = month(e.endDate);
      if (startDate && endDate && endDate < startDate) endDate = "";
      return { title: clip(e.title, 200) ?? "", company: clip(e.company, 200) ?? "", startDate, endDate, description: clip(e.description, 4000) ?? "" };
    })
    .filter((e) => e.title)
    .slice(0, MAX_EXPERIENCES);
  return out.length ? out : undefined;
}

/** "linkedin.com/in/jane", "/in/jane" or a bare "/jane" → the canonical profile URL the form accepts. */
function linkedinProfile(raw: string | null | undefined): string | undefined {
  const v = raw?.trim().replace(/[?#].*$/, "").replace(/\/+$/, "");
  if (!v) return undefined;
  const slug = v.match(/linkedin\.com\/in\/([^\s/]+)$/i)?.[1] ?? v.match(/^(?:\/?in\/|[/@])?([\p{L}\d_%-]{3,100})$/u)?.[1];
  return slug ? `https://www.linkedin.com/in/${slug}` : undefined;
}

export async function extractResumeWithAi(input: { text?: string; file?: AiFile }): Promise<ResumeDraft> {
  const r = await structured({
    task: "resume.extract",
    system: SYSTEM,
    user: input.text ? untrusted("Resume", input.text) : "The resume is the attached PDF.",
    schema: aiResumeSchema,
    schemaName: "candidate_profile",
    files: input.file ? [input.file] : undefined,
    timeoutMs: 90_000,
  });
  const email = r.email?.trim().toLowerCase();
  const country = r.locationCountry?.trim().toUpperCase();
  const years = r.yearsExperience;
  return {
    fullName: clip(r.fullName, 160),
    email: email && z.email().safeParse(email).success ? email : undefined,
    phone: normalizePhone(r.phone, country) || clip(r.phone, 40),
    linkedinUrl: linkedinProfile(r.linkedinUrl),
    headline: clip(r.headline, 200),
    summary: clip(r.summary, 5000),
    locationCity: clip(r.locationCity, 100),
    locationRegion: clip(r.locationRegion, 100),
    locationCountry: country && /^[A-Z]{2}$/.test(country) ? country : undefined,
    workArrangements: r.workArrangements.length ? [...new Set(r.workArrangements)] : undefined,
    seniority: r.seniority ?? undefined,
    yearsExperience: years !== null && years >= 0 && years <= 70 ? String(Math.floor(years)) : undefined,
    skills: normalizeSkills(r.skills.map((s) => s.slice(0, 60))).slice(0, 60).join(", ") || undefined,
    languages: normalizeSkills(r.languages).slice(0, 10).join(", ") || undefined,
    experiences: toExperiences(r.experiences),
    source: "resume_upload",
  };
}

// "Page 1/2", "Resume", "Curriculum vitae": headers that print above the name.
const PAGE_FURNITURE = /^(?:(?:page|página|pagina)\s*)?\d+\s*(?:\/|of|de|sur)\s*\d+$|^(?:page|página|pagina)\s*\d+$|^(?:resume|résumé|cv|curriculum(?: vitae)?|currículo)$/iu;
const NAME = /^\p{Lu}[\p{L}'’.-]*(?:\s+[\p{L}'’.-]+){1,5}$/u;
const SUMMARY_HEADING = /^(?:(?:professional|executive|career)\s+)?(?:summary|profile)\s*:?$|^(?:about me|resumo(?: profissional)?|perfil(?: profissional)?|sobre mim|sommaire|profil(?: professionnel)?)\s*:?$/iu;
const OTHER_HEADING = /^(?:(?:related|relevant|professional|work|key|core|technical)\s+)*(?:education|experience|employment|skills|certifications?|languages|projects|competencies|history)\b.{0,30}$|^(?:forma[çc][ãa]o|experi[êe]ncias?|habilidades|compet[êe]ncias|idiomas|formation|exp[ée]riences?|comp[ée]tences|langues|certifica[çc][õo]es)\b.{0,30}$/iu;

/** The paragraph under a "Summary" heading, up to the next heading, blank line or bullet. */
function findSummary(lines: string[]): string | undefined {
  const start = lines.findIndex((l) => SUMMARY_HEADING.test(l));
  if (start < 0) return undefined;
  const body: string[] = [];
  for (const l of lines.slice(start + 1, start + 16)) {
    if (!l) {
      if (body.length) break;
      continue;
    }
    if (/^[•▪●*-]/.test(l) || OTHER_HEADING.test(l)) break;
    body.push(l);
  }
  const text = body.join(" ");
  return text.length >= 40 ? text.slice(0, 5000) : undefined;
}

/** No-AI floor: name, contact details, a labelled summary and literally-mentioned skills only. */
export function extractResumeRuleBased(raw: string): ResumeDraft {
  const text = cleanText(raw);
  const lines = text.split("\n");
  const email = text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0]?.toLowerCase();
  // "(778) 222-9678" has two groups after the area code; without parentheses three are required, so "2014-2015" never matches.
  const phone = text.match(
    /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,3}\)[\s.-]?\d{3,5}[\s.-]?\d{3,5}|\d{2,5}[\s.-]?\d{3,5}[\s.-]?\d{3,5})/,
  )?.[0];
  const linkedin = text.match(/linkedin\.com\/in\/[^\s|,;)]+/i)?.[0] ?? text.match(/linkedin\s*:\s*((?:[/@]|in\/)[^\s|,;]+)/i)?.[1];
  const firstLine = lines.find((l) => l.length > 2 && !PAGE_FURNITURE.test(l));
  return {
    fullName: firstLine && firstLine.length <= 60 && NAME.test(firstLine) ? firstLine : undefined,
    email: email && z.email().safeParse(email).success ? email : undefined,
    phone: phone ? normalizePhone(phone) || phone.trim() : undefined,
    linkedinUrl: linkedinProfile(linkedin),
    summary: findSummary(lines),
    skills: findSkills(text.toLowerCase()).join(", ") || undefined,
    source: "resume_upload",
  };
}
