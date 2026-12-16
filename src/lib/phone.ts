import { AsYouType, getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

export type { CountryCode };

export const PHONE_COUNTRIES: CountryCode[] = getCountries();
export const isPhoneCountry = (c: string | null | undefined): c is CountryCode => !!c && (PHONE_COUNTRIES as string[]).includes(c);
export const callingCode = (c: CountryCode) => getCountryCallingCode(c);

/**
 * Free text → E.164 ("+5511987654321"). Numbers without "+" are read in `country`.
 * Returns null when empty, false when it can't be a phone number.
 */
export function normalizePhone(raw: string | null | undefined, country?: string | null): string | null | false {
  const v = raw?.trim();
  if (!v) return null;
  const p = parsePhoneNumberFromString(v, isPhoneCountry(country) ? country : undefined);
  return p?.isPossible() ? p.number : false;
}

/** Stored phone → "+1 514 555 1234" for display. Anything unparseable is shown as stored. */
export function formatPhone(stored: string | null | undefined): string {
  if (!stored) return "";
  return parsePhoneNumberFromString(stored)?.formatInternational() ?? stored;
}

/** National digits as the user types → "(514) 555-1234" in that country's format. */
export const formatAsYouType = (digits: string, country: CountryCode) => new AsYouType(country).input(digits);

/** Stored phone → the country and national digits the input edits. */
export function splitPhone(stored: string | null | undefined, fallback: CountryCode): { country: CountryCode; digits: string } {
  const p = stored ? parsePhoneNumberFromString(stored, fallback) : undefined;
  if (p?.country) return { country: p.country, digits: p.nationalNumber };
  return { country: fallback, digits: (stored ?? "").replace(/\D/g, "") };
}
