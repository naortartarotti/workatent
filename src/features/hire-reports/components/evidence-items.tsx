"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { ChevronDown, Paperclip, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/shared/native-select";
import { cn } from "@/lib/utils";
import { useGlobalT, useT } from "@/i18n/client";
import { HIRE_EVIDENCE_TYPES } from "../schemas";
import { EVIDENCE_ACCEPT, EvidenceFileRow } from "./evidence-uploads";
import { useHireEvidenceUploads, type HireEvidenceState } from "./hire-evidence-list";

export { newItem, validateItems, itemsToPost, type ItemDraft, type ItemErrors } from "../form-helpers";
import type { ItemDraft, ItemErrors } from "../form-helpers";
import { newItem } from "../form-helpers";

/**
 * S5 / S8 evidence list: one row per piece of evidence — type, date, and a link OR an attached file; the capture
 * date sits under the row's "More". Underneath, the server contract is unchanged: every row is a dated item
 * (`items`), and an attached file goes to `fileIds` (the server doesn't link a file to its item).
 * **Add another item** focuses the new row's Type; **Remove item** focuses the previous row's Type, or **Add**.
 */
export function EvidenceItems({
  items,
  setItems,
  errors,
  min,
  today,
  tail,
  orgSlug,
  referralId,
  kind,
  filedRef,
  onFilesChange,
}: {
  items: ItemDraft[];
  setItems: (fn: (items: ItemDraft[]) => ItemDraft[]) => void;
  errors: ItemErrors;
  /** 1 for a report, 0 for a rebuttal. */
  min: number;
  today: string;
  /** Show the per-item "This item shows when the process started" checkbox (tail filing, BR-6). */
  tail: boolean;
  orgSlug: string;
  referralId: string;
  kind: "hire_report" | "hire_rebuttal";
  /** Set to true by the parent once filed, so the attached files aren't discarded on unmount. */
  filedRef: RefObject<boolean>;
  onFilesChange: (s: HireEvidenceState) => void;
}) {
  const t = useT("referrals");
  const tg = useGlobalT();
  const uid = useId();
  const uploads = useHireEvidenceUploads(orgSlug, referralId, kind, filedRef);
  const [pickErrors, setPickErrors] = useState<Record<string, string | undefined>>({});
  const [moreOpen, setMoreOpen] = useState<Record<string, boolean>>({});
  const typeRefs = useRef(new Map<string, HTMLSelectElement>());
  const attachRefs = useRef(new Map<string, HTMLButtonElement>());
  const addRef = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const pickFor = useRef<string | null>(null);
  const patch = (key: string, p: Partial<ItemDraft>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)));

  const report = useRef(onFilesChange);
  useEffect(() => { report.current = onFilesChange; });
  useEffect(() => { report.current(uploads.state); }, [uploads.state]);

  const fileFor = (key: string) => uploads.rows.find((r) => r.key === key);

  const add = () => {
    const it = newItem();
    setItems((xs) => [...xs, it]);
    requestAnimationFrame(() => typeRefs.current.get(it.key)?.focus());
  };
  const remove = (i: number) => {
    const it = items[i];
    const prev = items[i - 1];
    if (fileFor(it.key)) uploads.remove(it.key);
    setItems((xs) => xs.filter((_, j) => j !== i));
    requestAnimationFrame(() => (prev ? typeRefs.current.get(prev.key) : addRef.current)?.focus());
  };
  const attach = (key: string) => {
    pickFor.current = key;
    fileInput.current?.click();
  };
  const removeFile = (key: string) => {
    uploads.remove(key);
    requestAnimationFrame(() => attachRefs.current.get(key)?.focus());
  };

  return (
    <div className="grid gap-3">
      <input
        ref={fileInput}
        type="file"
        accept={EVIDENCE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const key = pickFor.current;
          if (key && e.target.files?.length) {
            const err = uploads.pick([e.target.files[0]], key);
            setPickErrors((p) => ({ ...p, [key]: err }));
          }
          e.target.value = "";
        }}
      />
      {items.length ? (
        <ol className="grid gap-3" aria-label={t("hireReport.evidence")}>
          {items.map((it, i) => {
            const err = (f: string) => errors[`${i}.${f}`];
            const id = (f: string) => `${uid}-${it.key}-${f}`;
            const file = fileFor(it.key);
            const showMore = moreOpen[it.key] || !!it.capturedOn || !!err("capturedOn");
            const pickError = pickErrors[it.key];
            return (
              <li key={it.key}>
                <fieldset className="grid gap-3 rounded-2xl border border-border p-4">
                  <legend className="px-1 text-sm font-semibold">{t("hireReport.item.legend", { n: i + 1 })}</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field id={id("type")} label={t("hireReport.item.type")} error={err("type")} required>
                      <NativeSelect
                        ref={(el) => { if (el) typeRefs.current.set(it.key, el); else typeRefs.current.delete(it.key); }}
                        id={id("type")}
                        value={it.type}
                        onChange={(e) => patch(it.key, { type: e.target.value })}
                        aria-required
                        aria-invalid={err("type") ? true : undefined}
                        aria-describedby={err("type") ? `${id("type")}-error` : undefined}
                      >
                        <option value="">{tg("common.none")}</option>
                        {HIRE_EVIDENCE_TYPES.map((v) => <option key={v} value={v}>{tg(`labels.hireEvidenceType.${v}`)}</option>)}
                      </NativeSelect>
                    </Field>
                    <Field id={id("date")} label={t("hireReport.item.date")} error={err("itemDate")} required>
                      <Input
                        id={id("date")}
                        type="date"
                        max={today}
                        value={it.itemDate}
                        onChange={(e) => patch(it.key, { itemDate: e.target.value })}
                        aria-required
                        aria-invalid={err("itemDate") ? true : undefined}
                        aria-describedby={err("itemDate") ? `${id("date")}-error` : undefined}
                      />
                    </Field>
                  </div>

                  {/* A link OR a file: attaching hides the link; a typed link hides "Attach a file". */}
                  <div aria-live="polite" className="grid gap-2">
                    {file ? (
                      <EvidenceFileRow row={file} onRemove={() => removeFile(it.key)} onRetry={() => uploads.retry(it.key)} />
                    ) : (
                      <>
                        <Field id={id("url")} label={t("hireReport.item.link")} error={err("url")}>
                          <Input
                            id={id("url")}
                            type="url"
                            inputMode="url"
                            placeholder="https://"
                            maxLength={2000}
                            value={it.url}
                            onChange={(e) => patch(it.key, { url: e.target.value })}
                            aria-invalid={err("url") ? true : undefined}
                            aria-describedby={err("url") ? `${id("url")}-error` : undefined}
                          />
                        </Field>
                        {!it.url.trim() ? (
                          <Button
                            ref={(el) => { if (el) attachRefs.current.set(it.key, el); else attachRefs.current.delete(it.key); }}
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-11 justify-self-start sm:min-h-9"
                            aria-describedby={pickError ? `${id("file")}-error` : undefined}
                            onClick={() => attach(it.key)}
                          >
                            <Paperclip className="size-4" aria-hidden /> {t("hireReport.item.attach")}
                          </Button>
                        ) : null}
                      </>
                    )}
                    {pickError && !file ? <p id={`${id("file")}-error`} role="alert" className="text-xs font-medium text-danger">{pickError}</p> : null}
                  </div>

                  {tail ? (
                    <Label className="flex min-h-11 items-start gap-3 rounded-xl bg-muted/40 p-3 leading-5 font-normal">
                      <Checkbox checked={it.backsTail} onCheckedChange={(v) => patch(it.key, { backsTail: v === true })} className="mt-0.5" />
                      <span className="text-sm text-pretty">{t("hireReport.item.backsTail")}</span>
                    </Label>
                  ) : null}

                  {showMore ? (
                    <div id={id("more")} className="grid gap-3 sm:grid-cols-2">
                      <Field id={id("captured")} label={t("hireReport.item.captured")} error={err("capturedOn")}>
                        <Input
                          id={id("captured")}
                          type="date"
                          min={it.itemDate || undefined}
                          max={today}
                          value={it.capturedOn}
                          onChange={(e) => patch(it.key, { capturedOn: e.target.value })}
                          aria-invalid={err("capturedOn") ? true : undefined}
                          aria-describedby={err("capturedOn") ? `${id("captured")}-error` : undefined}
                        />
                      </Field>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-1">
                    {!it.capturedOn && !err("capturedOn") ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="min-h-11 text-muted-foreground sm:min-h-9"
                        aria-expanded={showMore}
                        aria-controls={showMore ? id("more") : undefined}
                        onClick={() => setMoreOpen((m) => ({ ...m, [it.key]: !showMore }))}
                      >
                        <ChevronDown className={cn("size-4 transition-transform motion-reduce:transition-none", showMore && "rotate-180")} aria-hidden /> {t("hireReport.item.more")}
                      </Button>
                    ) : null}
                    {items.length > min ? (
                      <Button type="button" variant="ghost" size="sm" className="min-h-11 text-muted-foreground sm:min-h-9" onClick={() => remove(i)}>
                        <X className="size-4" aria-hidden /> {t("hireReport.item.remove", { n: i + 1 })}
                      </Button>
                    ) : null}
                  </div>
                </fieldset>
              </li>
            );
          })}
        </ol>
      ) : null}
      {items.length < 5 ? (
        <Button ref={addRef} type="button" variant="outline" className="min-h-11 justify-self-start" onClick={add}>
          <Plus className="size-4" aria-hidden /> {t("hireReport.item.add")}
        </Button>
      ) : null}
    </div>
  );
}

/** "What counts as evidence?": the evidence guidance, collapsed under one line (native disclosure, keyboard-operable). */
export function EvidenceHelp({ partner }: { partner: string }) {
  const t = useT("referrals");
  return (
    <details className="group text-xs text-muted-foreground">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-md font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8 [&::-webkit-details-marker]:hidden">
        <ChevronDown className="size-3.5 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
        {t("hireReport.evidenceHelp")}
      </summary>
      <ul className="mt-1 grid list-disc gap-1 pl-5 text-pretty">
        <li>{t("hireReport.evidenceCounts")}</li>
        <li>{t("hireReport.weightHint")}</li>
        <li>{t("hireReport.item.linkHint")}</li>
        <li>{t("hireReport.filesHint", { partner })}</li>
      </ul>
    </details>
  );
}

function Field({ id, label, error, hint, required, children }: { id: string; label: string; error?: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
        {required ? <span className="text-danger" aria-hidden> *</span> : null}
      </Label>
      {children}
      {hint && !error ? <p id={`${id}-hint`} className="text-xs text-pretty text-muted-foreground">{hint}</p> : null}
      {error ? <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">{error}</p> : null}
    </div>
  );
}
