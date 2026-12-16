import { describe, expect, it } from "vitest";
import en from "@/i18n/messages/en";
import fr from "@/i18n/messages/fr";
import { createGlobalTranslator } from "@/i18n/translate";
import { createFormatter } from "@/i18n/format";
import { changedRows, feeLong, feeShort, shareAtHire, termsFromState, type TermsView } from "../terms-display";
import { hiddenReasonOf } from "../nudge";

const plain = (s: string) => s.replace(/[  ]/g, " ");
const tgEn = createGlobalTranslator(en, "en");
const tgFr = createGlobalTranslator(fr, "fr");
const fEn = createFormatter("en");
const fFr = createFormatter("fr");

const v1: TermsView = {
  versionNo: 1, publishedAt: "2026-11-01T12:00:00Z", kind: "job", feeBasis: "pct_base", rateBps: 2000, flatFeeMinor: null, minFeeMinor: null,
  currency: "CAD", searchType: "contingent_shared", guaranteeDays: 90, guaranteeRemedy: "replacement_then_prorata", paymentTermsDays: 30, ownershipMonths: 6,
};

describe("fee texts", () => {
  it("short form for the KPI tile, sent list and opportunities", () => {
    expect(feeShort(v1, tgEn, fEn)).toBe("20% of base");
    expect(plain(feeShort({ ...v1, feeBasis: "pct_total_cash", rateBps: 2250 }, tgFr, fFr))).toBe("22,5 % de la rémunération globale");
    expect(plain(feeShort({ ...v1, feeBasis: "flat", rateBps: null, flatFeeMinor: 1_500_000 }, tgEn, fEn))).toBe("CAD 15,000 flat");
    expect(plain(feeShort({ ...v1, feeBasis: "flat", rateBps: null, flatFeeMinor: 1_500_000 }, tgFr, fFr))).toBe("15 000 CAD (forfait)");
  });

  it("long form for the Placement fee row, with the currency code on flat amounts", () => {
    expect(feeLong(v1, tgEn, fEn)).toBe("20% of first-year base salary");
    expect(plain(feeLong({ ...v1, feeBasis: "flat", rateBps: null, flatFeeMinor: 1_500_000 }, tgEn, fEn))).toBe("CAD 15,000.00 flat fee");
  });

  it("names both the share and the fee rate when there's no frozen estimate (BR-36)", () => {
    expect(shareAtHire(4500, v1, tgEn, fEn)).toBe("45% of the fee (fee: 20% of the base salary at hire)");
    expect(shareAtHire(4500, { feeBasis: "pct_total_cash", rateBps: 1500 }, tgEn, fEn)).toBe("45% of the fee (fee: 15% of total cash at hire)");
  });
});

describe("changedRows (S5-e Changed badges)", () => {
  it("flags exactly the rows that differ", () => {
    expect([...changedRows(v1, { ...v1, versionNo: 2, guaranteeDays: 60 })]).toEqual(["guarantee"]);
    expect([...changedRows(v1, { ...v1, rateBps: 2200, ownershipMonths: 12 })].sort()).toEqual(["fee", "window"]);
    expect([...changedRows(v1, { ...v1, currency: "USD" })]).toEqual(["currency"]);
    expect(changedRows(null, v1).size).toBe(0);
  });
});

describe("owner nudge (BR-7)", () => {
  it("nudges only for a missing fee, a non-permanent contract or a missing client name", () => {
    expect(hiddenReasonOf({ partner_visible: false, hidden_reason: "no_fee" })).toBe("no_fee");
    // N3 BR-1: the fourth reason, (d) no client name.
    expect(hiddenReasonOf({ partner_visible: false, hidden_reason: "no_client_name" })).toBe("no_client_name");
    expect(hiddenReasonOf({ partner_visible: false, hidden_reason: "not_open" })).toBeNull();
    expect(hiddenReasonOf({ partner_visible: false, hidden_reason: "not_active" })).toBeNull();
    expect(hiddenReasonOf({ partner_visible: true, hidden_reason: null })).toBeNull();
    expect(hiddenReasonOf(null)).toBeNull();
  });

  it("reads no version as no terms", () => {
    const empty = { terms_version_id: null, version_no: null, published_at: null, fee_basis: null, rate_bps: null, flat_fee_minor: null, min_fee_minor: null, currency: null, search_type: null, guarantee_days: null, guarantee_remedy: null, payment_terms_days: null, ownership_months: null };
    expect(termsFromState(empty)).toBeNull();
  });
});
