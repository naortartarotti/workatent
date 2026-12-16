"use client";

import { useState, useTransition, type DragEvent } from "react";
import {
  CheckCircle2,
  FileText,
  Link2,
  Loader2,
  RotateCcw,
  Sparkles,
  TriangleAlert,
  Type,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Panel } from "@/components/shared/card";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import type { ActionResult } from "@/lib/actions/result";
import { importResume, type ResumeImportResult } from "../resume-actions";
import { CandidateForm, type CandidateDefaults } from "./candidate-form";

type Mode = "file" | "url" | "text";
const MODES: { mode: Mode; icon: typeof Type }[] = [
  { mode: "file", icon: FileText },
  { mode: "url", icon: Link2 },
  { mode: "text", icon: Type },
];
const MAX_BYTES = 10 * 1024 * 1024;
const formatSize = (n: number) =>
  n < 1024 * 1024
    ? `${Math.max(1, Math.round(n / 1024))} KB`
    : `${(n / 1024 / 1024).toFixed(1)} MB`;

// The candidate document store takes PDF and DOCX (schemas.ts ALLOWED_DOC_TYPES); TXT/MD resumes are only read.
const KEEPABLE = new Set(["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]);

/** New-candidate page: the resume import leads; the form below starts with just the name. */
export function NewCandidateFlow({
  orgSlug,
  ai,
  action,
  cancelHref,
  submitLabel,
  defaults,
  countryDefault,
}: {
  orgSlug: string;
  ai: boolean;
  action: (
    state: ActionResult | null,
    formData: FormData,
  ) => Promise<ActionResult>;
  cancelHref: string;
  submitLabel: string;
  defaults: CandidateDefaults;
  countryDefault?: string;
}) {
  const [imported, setImported] = useState<{
    result: ResumeImportResult;
    file: File | null;
    version: number;
  } | null>(null);
  const keep = imported?.file ?? null;
  // The resume used for the import is attached to the candidate on save (no second upload).
  const submit = (state: ActionResult | null, formData: FormData) => {
    if (keep) formData.set("resumeFile", keep);
    return action(state, formData);
  };
  return (
    <div className="grid w-full max-w-4xl gap-5">
      <ResumeImport
        orgSlug={orgSlug}
        ai={ai}
        result={imported?.result ?? null}
        keepsFile={!!keep}
        onReset={() => setImported(null)}
        onImported={(result, file) =>
          setImported((prev) => ({
            result,
            file: file && KEEPABLE.has(file.type) ? file : null,
            version: (prev?.version ?? 0) + 1,
          }))
        }
      />
      <CandidateForm
        key={imported?.version ?? 0}
        variant="new"
        imported={!!imported}
        countryDefault={countryDefault}
        action={submit}
        cancelHref={cancelHref}
        submitLabel={submitLabel}
        defaults={{ ...defaults, ...(imported?.result.draft ?? {}) }}
      />
    </div>
  );
}

function ResumeImport({
  orgSlug,
  ai,
  result,
  keepsFile,
  onImported,
  onReset,
}: {
  orgSlug: string;
  ai: boolean;
  result: ResumeImportResult | null;
  keepsFile: boolean;
  onImported: (r: ResumeImportResult, file: File | null) => void;
  onReset: () => void;
}) {
  const t = useT("candidates");
  const [mode, setMode] = useState<Mode>("file");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const ready =
    mode === "text"
      ? text.trim().length > 0
      : mode === "url"
        ? url.trim().length > 0
        : !!file;

  const pick = (f: File | undefined | null) => {
    setError(null);
    if (!f) return;
    if (!/\.(pdf|docx|txt|md)$/i.test(f.name))
      return setError(t("resume.errors.fileType"));
    if (f.size > MAX_BYTES) return setError(t("resume.errors.fileSize"));
    setFile(f);
  };

  const submit = () =>
    start(async () => {
      setError(null);
      const fd = new FormData();
      fd.set("mode", mode);
      if (mode === "text") fd.set("text", text);
      if (mode === "url") fd.set("url", url);
      if (mode === "file" && file) fd.set("file", file);
      const r = await importResume(orgSlug, fd);
      if (!r.ok) return setError(r.error);
      if (r.data) onImported(r.data, mode === "file" ? file : null);
    });

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files?.[0]);
  };

  if (result) {
    return (
      <Panel className={cn("flex flex-wrap items-center gap-4 p-5", result.aiFailed ? "border-warning/30 bg-warning-soft/50" : "border-success/30 bg-success-soft/50")}>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-on-solid", result.aiFailed ? "bg-warning" : "bg-success")}>
          {result.aiFailed ? <TriangleAlert className="size-5" aria-hidden /> : <CheckCircle2 className="size-5" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1" role="status">
          <p className="font-semibold">
            {t("resume.done", { count: result.filled.length })}
          </p>
          <p className="text-sm text-muted-foreground">
            {t(result.ai ? "resume.doneAi" : result.aiFailed ? "resume.doneAiFailed" : "resume.doneBasic")}
          </p>
          {keepsFile ? <p className="text-sm text-muted-foreground">{t("resume.keepsFile")}</p> : null}
        </div>
        <Button variant="outline" size="sm" onClick={onReset}>
          <RotateCcw className="size-4" aria-hidden /> {t("resume.again")}
        </Button>
      </Panel>
    );
  }

  return (
    <Panel className="relative grid gap-5 overflow-hidden p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-tile-yellow/40 blur-3xl"
      />
      <div className="relative flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tile-yellow text-tile-foreground">
          <Sparkles className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="text-base font-semibold">{t("resume.title")}</h2>
          <p className="text-sm text-muted-foreground">
            {ai ? t("resume.subtitleAi") : t("resume.subtitle")}
          </p>
        </div>
      </div>

      <div
        role="tablist"
        aria-label={t("resume.title")}
        className="relative inline-flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-muted p-1"
      >
        {MODES.map(({ mode: m, icon: Icon }) => {
          return (
            <button
              key={m}
              type="button"
              role="tab"
              id={`resume-tab-${m}`}
              aria-selected={mode === m}
              aria-controls={`resume-panel-${m}`}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                mode === m
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {t(`resume.tabs.${m}`)}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`resume-panel-${mode}`}
        aria-labelledby={`resume-tab-${mode}`}
        className="relative grid gap-2"
      >
        {mode === "url" ? (
          <>
            <Label htmlFor="resume-url" className="text-sm font-medium">
              {t("resume.urlLabel")}
            </Label>
            <Input
              id="resume-url"
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && ready && !pending) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder={t("resume.urlPlaceholder")}
              aria-describedby="resume-url-hint"
              className="bg-background"
            />
            <p id="resume-url-hint" className="text-xs text-muted-foreground">
              {t("resume.urlHint")}
            </p>
          </>
        ) : mode === "text" ? (
          <>
            <Label htmlFor="resume-text" className="sr-only">
              {t("resume.textLabel")}
            </Label>
            <Textarea
              id="resume-text"
              rows={7}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("resume.textPlaceholder")}
              className="bg-background"
            />
          </>
        ) : (
          <>
            <label
              htmlFor="resume-file"
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed bg-background px-5 py-8 text-center transition-colors",
                dragging
                  ? "border-info bg-info-soft/50"
                  : "border-border hover:border-foreground/30",
              )}
            >
              {file ? (
                <FileText className="size-7 text-info" aria-hidden />
              ) : (
                <Upload className="size-7 text-muted-foreground" aria-hidden />
              )}
              <span className="text-sm font-medium">
                {file
                  ? t("resume.fileChosen", {
                      name: file.name,
                      size: formatSize(file.size),
                    })
                  : t("resume.fileDrop")}
              </span>
              <span className="text-xs text-muted-foreground">
                {ai ? t("resume.fileHintAi") : t("resume.fileHint")}
              </span>
            </label>
            <input
              id="resume-file"
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              className="sr-only"
              onChange={(e) => pick(e.target.files?.[0])}
            />
          </>
        )}
        {error ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>

      <div className="relative flex flex-wrap items-center gap-3">
        <Button type="button" onClick={submit} disabled={!ready || pending}>
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Sparkles className="size-4" aria-hidden />
          )}
          {pending ? t("resume.working") : t("resume.submit")}
        </Button>
        <span className="text-sm text-muted-foreground">
          {t("resume.skip")}
        </span>
      </div>
    </Panel>
  );
}
