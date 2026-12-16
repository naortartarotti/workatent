import type { getCandidate } from "./queries";
import type { CandidateDefaults } from "./components/candidate-fields";
import { minorToMajorString } from "@/lib/money/format";

type Candidate = NonNullable<Awaited<ReturnType<typeof getCandidate>>>;
type ExperienceRow = { title: string; company: string | null; start_date: string | null; end_date: string | null; description: string | null };

/** A stored candidate as the form fields expect it (strings, "yes"/"no", comma lists, major-unit money). */
export function toCandidateDefaults(c: Candidate, experiences: ExperienceRow[], orgCurrency: string): CandidateDefaults {
  const cur = c.salary_currency ?? orgCurrency;
  return {
    fullName: c.full_name,
    email: c.email ?? "",
    phone: c.phone ?? "",
    headline: c.headline ?? "",
    summary: c.summary ?? "",
    locationCity: c.location_city ?? "",
    locationRegion: c.location_region ?? "",
    locationCountry: c.location_country ?? "",
    openToRelocation: c.open_to_relocation,
    linkedinUrl: c.linkedin_url ?? "",
    postalCode: c.postal_code ?? "",
    travelAvailability: c.travel_availability ?? "",
    relocationScope: c.relocation_scope ?? (c.open_to_relocation ? "country" : ""),
    relocationDestinations: c.relocation_destinations.join(", "),
    hasPassport: c.has_passport === null ? "" : c.has_passport ? "yes" : "no",
    passportCountries: c.passport_countries.join(", "),
    workAuthorization: c.work_authorization.join(", "),
    workArrangements: c.work_arrangements,
    seniority: c.seniority ?? "",
    yearsExperience: c.years_experience?.toString() ?? "",
    experiences: experiences.map((e) => ({
      title: e.title,
      company: e.company ?? "",
      startDate: e.start_date?.slice(0, 7) ?? "",
      endDate: e.end_date?.slice(0, 7) ?? "",
      description: e.description ?? "",
    })),
    skills: c.skills.join(", "),
    languages: c.languages.join(", "),
    tags: c.tags.join(", "),
    salaryMin: c.salary_expectation_min !== null ? minorToMajorString(c.salary_expectation_min, cur) : "",
    salaryMax: c.salary_expectation_max !== null ? minorToMajorString(c.salary_expectation_max, cur) : "",
    salaryCurrency: cur,
    availableFrom: c.available_from ?? "",
    notes: c.notes ?? "",
    sourceDetail: c.source_detail ?? "",
    privacyNoticeGiven: Boolean(c.privacy_notice_given_at),
  };
}
