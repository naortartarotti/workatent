"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/i18n/client";
import { INTL_LOCALE } from "@/i18n/config";
import { cn } from "@/lib/utils";
import { PHONE_COUNTRIES, callingCode, formatAsYouType, isPhoneCountry, normalizePhone, splitPhone, type CountryCode } from "@/lib/phone";

const flag = (c: string) => String.fromCodePoint(...[...c].map((ch) => 0x1f1a5 + ch.charCodeAt(0)));
const MAX_DIGITS = 15; // E.164
const noop = () => () => {};

/**
 * Phone number: country code + digits only, formatted as typed in that country's style.
 * Posts E.164 ("+15145551234") in `name`. Pasting an international number ("+55 11 …") picks the country.
 */
export function PhoneInput({
  id,
  name,
  label,
  countryLabel,
  defaultValue,
  defaultCountry,
  error,
}: {
  id: string;
  name: string;
  label: string;
  /** Accessible name of the country-code picker. */
  countryLabel: string;
  defaultValue?: string;
  defaultCountry?: string;
  error?: string | string[];
}) {
  const locale = useLocale();
  const initial = useMemo(() => splitPhone(defaultValue, isPhoneCountry(defaultCountry) ? defaultCountry : "CA"), [defaultValue, defaultCountry]);
  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [digits, setDigits] = useState(initial.digits);

  // Country names come from the runtime's ICU data, which differs between Node and the browser
  // ("Falkland Islands" vs "Falkland Islands (Islas Malvinas)"): the server and the first client
  // render use ISO codes so hydration matches, then the browser swaps in localized names.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const options = useMemo(() => {
    let names: Intl.DisplayNames | null = null;
    if (hydrated) {
      try {
        names = new Intl.DisplayNames([INTL_LOCALE[locale]], { type: "region" });
      } catch {}
    }
    return PHONE_COUNTRIES.map((c) => ({ c, name: names?.of(c) ?? c })).sort((a, b) => a.name.localeCompare(b.name, INTL_LOCALE[locale]));
  }, [locale, hydrated]);

  const shown = digits ? formatAsYouType(digits, country) : "";

  const onChange = (raw: string) => {
    if (raw.trim().startsWith("+")) {
      const s = splitPhone(raw.replace(/[^\d+]/g, ""), country);
      setCountry(s.country);
      setDigits(s.digits.slice(0, MAX_DIGITS));
      return;
    }
    let next = raw.replace(/\D/g, "").slice(0, MAX_DIGITS);
    // Deleting a separator ("-", ")", " ") removes no digit: drop the digit before it instead.
    if (next === digits && raw.length < shown.length) next = next.slice(0, -1);
    setDigits(next);
  };

  const posted = digits ? normalizePhone(digits, country) || `+${callingCode(country)}${digits}` : "";
  const msg = Array.isArray(error) ? error[0] : error;

  return (
    <div className="grid content-start gap-1">
      <div className={cn("flex h-10 items-stretch rounded-xl border border-input bg-background focus-within:ring-[3px] focus-within:ring-ring/50", msg && "border-danger")}>
        <span className="flex items-center pl-3 text-muted-foreground" aria-hidden>
          <Phone className="size-4" />
        </span>
        <select
          aria-label={countryLabel}
          value={country}
          onChange={(e) => setCountry(e.target.value as CountryCode)}
          className="w-[5.5rem] shrink-0 cursor-pointer truncate bg-transparent pl-2 text-sm outline-none"
        >
          {options.map(({ c, name: n }) => (
            <option key={c} value={c}>
              {flag(c)} +{callingCode(c)} {n}
            </option>
          ))}
        </select>
        <Input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={shown}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          placeholder={label}
          aria-invalid={msg ? true : undefined}
          className="h-full flex-1 rounded-l-none border-0 bg-transparent pl-2 shadow-none focus-visible:ring-0"
        />
      </div>
      {msg ? <p role="alert" className="text-xs font-medium text-danger">{msg}</p> : null}
      <input type="hidden" name={name} value={posted} />
    </div>
  );
}
