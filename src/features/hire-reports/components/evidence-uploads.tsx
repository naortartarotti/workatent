"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { CheckCircle2, CircleAlert, FileText, Loader2, Plus, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useFormatter, useT } from "@/i18n/client";
import type { ActionResult } from "@/lib/actions/result";

/**
 * One evidence uploader for the objection (claim) files and the N3 hire evidence: the N1 rows (uploading →
 * processing → ready / rejected / upload failed, same copy, `aria-live`), a 2 s poll while files are scanned, and
 * drafts never attached removed when the form unmounts (orphans are also purged server-side). The caller passes
 * its own upload / list / remove Server Actions, so each bucket keeps its server contract.
 */
export const EVIDENCE_ACCEPT = ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg";

export type EvidenceUploadStatus = "uploading" | "processing" | "ready" | "rejected" | "failed";
export type EvidenceUpload = { key: string; name: string; size: number; status: EvidenceUploadStatus; file?: File; fileId?: string; uploadedAt?: string; sha?: string | null };
/** What the upload / list actions return per file (both evidence buckets share it). */
export type UploadedEvidenceFile = { id: string; size_bytes: number; uploaded_at: string; scan_status: string; sha256: string | null };

export type EvidenceUploadsState = { readyIds: string[]; count: number; notReady: number; rejected: boolean; failed: boolean };
export const EMPTY_UPLOADS: EvidenceUploadsState = { readyIds: [], count: 0, notReady: 0, rejected: false, failed: false };

const fromServer = (f: UploadedEvidenceFile): Pick<EvidenceUpload, "status" | "uploadedAt" | "size" | "sha"> => ({
  status: f.scan_status === "rejected" ? "rejected" : f.scan_status === "clean" && f.sha256 ? "ready" : "processing",
  uploadedAt: f.uploaded_at,
  size: f.size_bytes,
  sha: f.sha256,
});

export type EvidenceUploadsOptions = {
  upload: (file: File) => Promise<ActionResult<UploadedEvidenceFile>>;
  list: () => Promise<ActionResult<UploadedEvidenceFile[]>>;
  remove: (fileId: string) => void;
  /** Set to true by the parent once the files are attached, so they aren't discarded on unmount. */
  filedRef: RefObject<boolean>;
  types: Record<string, string>;
  maxBytes: number;
  maxFiles: number;
  /** A refused upload (`!ok`): returns the row status ("rejected" can only be removed). Default "failed". */
  onUploadError?: (error: string) => "failed" | "rejected";
};

export function useEvidenceUploads(opts: EvidenceUploadsOptions) {
  const t = useT("referrals");
  const [rows, setRows] = useState<EvidenceUpload[]>([]);
  const optsRef = useRef(opts);
  useEffect(() => { optsRef.current = opts; });
  const uploaded = useRef(new Set<string>());
  const cancelled = useRef(new Set<string>());

  useEffect(() => {
    const ids = uploaded.current;
    // The latest options are wanted at unmount (the parent flips `filedRef` after attaching), not a snapshot.
    const latest = optsRef;
    return () => {
      if (latest.current.filedRef.current) return;
      for (const fileId of ids) latest.current.remove(fileId);
    };
  }, []);

  const patch = (key: string, p: Partial<EvidenceUpload>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)));

  const send = async (key: string, file: File) => {
    try {
      const r = await optsRef.current.upload(file);
      if (cancelled.current.has(key)) {
        if (r.ok && r.data) optsRef.current.remove(r.data.id);
        return;
      }
      if (!r.ok) {
        patch(key, { status: optsRef.current.onUploadError?.(r.error) ?? "failed" });
        return;
      }
      if (!r.data) {
        patch(key, { status: "failed" });
        return;
      }
      uploaded.current.add(r.data.id);
      patch(key, { fileId: r.data.id, file: undefined, ...fromServer(r.data) });
    } catch {
      if (!cancelled.current.has(key)) patch(key, { status: "failed" });
    }
  };

  // Poll every 2 s while any file is being checked (the worker's scan + SHA-256).
  const processing = rows.some((r) => r.status === "processing");
  useEffect(() => {
    if (!processing) return;
    let inflight = false;
    const timer = setInterval(async () => {
      if (inflight) return;
      inflight = true;
      try {
        const r = await optsRef.current.list();
        if (r.ok && r.data) {
          const byId = new Map(r.data.map((x) => [x.id, x]));
          setRows((rs) => rs.map((row) => (row.fileId && byId.has(row.fileId) ? { ...row, ...fromServer(byId.get(row.fileId)!) } : row)));
        }
      } finally {
        inflight = false;
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [processing]);

  /** Validates and starts the picked files; returns the first refusal (type, size, too many) or undefined. */
  const pick = (list: FileList | File[] | null, key?: string): string | undefined => {
    if (!list?.length) return undefined;
    const { types, maxBytes, maxFiles } = optsRef.current;
    const room = maxFiles - rows.length;
    let err: string | undefined;
    const accepted: File[] = [];
    for (const file of list) {
      if (!(file.type in types)) err ??= t("claim.validation.fileType");
      else if (file.size > maxBytes) err ??= t("claim.validation.fileSize");
      else if (accepted.length >= room) err ??= t("claim.validation.tooManyFiles");
      else accepted.push(file);
    }
    const next = accepted.map((file, i) => ({ key: (i === 0 && key) || crypto.randomUUID(), name: file.name, size: file.size, status: "uploading" as const, file }));
    setRows((rs) => [...rs, ...next]);
    for (const row of next) void send(row.key, row.file);
    return err;
  };

  const remove = (key: string) => {
    const row = rows.find((r) => r.key === key);
    if (!row) return;
    if (row.status === "uploading") cancelled.current.add(row.key);
    if (row.fileId) {
      uploaded.current.delete(row.fileId);
      optsRef.current.remove(row.fileId);
    }
    setRows((rs) => rs.filter((r) => r.key !== key));
  };

  const retry = (key: string) => {
    const row = rows.find((r) => r.key === key);
    if (!row?.file) return;
    patch(key, { status: "uploading" });
    void send(key, row.file);
  };

  const state = useMemo<EvidenceUploadsState>(
    () => ({
      readyIds: rows.filter((r) => r.status === "ready" && r.fileId).map((r) => r.fileId!),
      count: rows.length,
      notReady: rows.filter((r) => r.status === "uploading" || r.status === "processing").length,
      rejected: rows.some((r) => r.status === "rejected"),
      failed: rows.some((r) => r.status === "failed"),
    }),
    [rows],
  );

  return { rows, pick, remove, retry, state };
}

export type EvidenceUploads = ReturnType<typeof useEvidenceUploads>;

/**
 * Add-files button + rows for a multi-file list (objection, contest, authorization check). Remove focuses the next
 * row's Remove, or the add button; Try again keeps focus on the row.
 */
export function EvidenceUploader({
  uploads,
  maxFiles,
  labelId,
  describedBy,
  error,
  onPickError,
  buttonRef,
}: {
  uploads: EvidenceUploads;
  maxFiles: number;
  /** The visible label of the list (names the `ul`). */
  labelId: string;
  /** Hint ids for the add button. */
  describedBy?: string;
  error?: string;
  onPickError: (error: string | undefined) => void;
  buttonRef?: RefObject<HTMLButtonElement | null>;
}) {
  const t = useT("referrals");
  const errorId = `${labelId}-error`;
  const input = useRef<HTMLInputElement>(null);
  const ownButton = useRef<HTMLButtonElement>(null);
  const button = buttonRef ?? ownButton;
  const removeButtons = useRef(new Map<string, HTMLButtonElement>());
  const { rows } = uploads;

  const remove = (row: EvidenceUpload) => {
    const i = rows.findIndex((r) => r.key === row.key);
    const after = rows[i + 1] ?? rows[i - 1];
    uploads.remove(row.key);
    requestAnimationFrame(() => (after ? removeButtons.current.get(after.key) : button.current)?.focus());
  };
  const retry = (row: EvidenceUpload) => {
    uploads.retry(row.key);
    // "Try again" disappears while uploading: keep focus on the row (its Cancel upload button).
    requestAnimationFrame(() => removeButtons.current.get(row.key)?.focus());
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        accept={EVIDENCE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          onPickError(uploads.pick(e.target.files));
          e.target.value = "";
        }}
      />
      {rows.length < maxFiles ? (
        <Button
          ref={button}
          type="button"
          variant="outline"
          className="min-h-11 justify-self-start"
          aria-describedby={[describedBy, error ? errorId : null].filter(Boolean).join(" ") || undefined}
          aria-invalid={error ? true : undefined}
          onClick={() => input.current?.click()}
        >
          <Plus className="size-4" aria-hidden /> {rows.length ? t("claim.addMoreFiles") : t("claim.addFiles")}
        </Button>
      ) : null}
      {error ? <p id={errorId} role="alert" className="text-xs font-medium text-danger">{error}</p> : null}
      {/* Uploading rows are aria-busy, so their "Uploading…" is announced here instead. */}
      <span className="sr-only" aria-live="polite">
        {rows.length ? t("claim.file.selectedSr", { count: rows.length }) : ""}
        {rows.filter((r) => r.status === "uploading").map((r) => ` · ${r.name} ${t("claim.file.uploading")}`).join("")}
      </span>
      {rows.length ? (
        <ul className="grid gap-2" aria-live="polite" aria-labelledby={labelId}>
          {rows.map((row) => (
            <li key={row.key}>
              <EvidenceFileRow row={row} onRemove={() => remove(row)} onRetry={() => retry(row)} removeRef={(el) => (el ? removeButtons.current.set(row.key, el) : removeButtons.current.delete(row.key))} />
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

/** One uploaded file: icon, name, status line (inside a polite live region), Try again and Remove / Cancel. */
export function EvidenceFileRow({ row, onRemove, onRetry, removeRef }: { row: EvidenceUpload; onRemove: () => void; onRetry: () => void; removeRef?: (el: HTMLButtonElement | null) => void }) {
  const t = useT("referrals");
  const f = useFormatter();
  const size = f.fileSize(row.size);
  // Indeterminate bar, no percentage (AC-65 as amended, PD-029): Server Actions report no upload progress.
  const uploadingLabel = t("claim.file.uploading");
  return (
    <div aria-busy={row.status === "uploading" || undefined} className={cn("grid gap-2 rounded-2xl border border-border/60 p-3", row.status === "rejected" && "border-danger/30 bg-danger-soft")}>
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted" aria-hidden>
          {row.status === "ready" ? (
            <CheckCircle2 className="size-4 text-success" />
          ) : row.status === "rejected" ? (
            <XCircle className="size-4 text-danger" />
          ) : row.status === "failed" ? (
            <CircleAlert className="size-4 text-warning" />
          ) : row.status === "processing" ? (
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
          ) : (
            <FileText className="size-4" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" title={row.name}>{row.name}</p>
          <p className={cn("text-xs text-pretty", row.status === "rejected" ? "text-danger" : "text-muted-foreground")}>
            <span className="sr-only">{row.name} </span>
            {row.status === "uploading"
              ? uploadingLabel
              : row.status === "processing"
                ? t("claim.file.processing")
                : row.status === "ready"
                  ? `${t("claim.file.ready", { size, when: f.etDateTimeShort(row.uploadedAt) })}${row.sha ? ` · ${row.sha.slice(0, 12)}…` : ""}`
                  : row.status === "rejected"
                    ? t("claim.file.rejected")
                    : t("claim.file.failed")}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          {row.status === "failed" && row.file ? (
            <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={onRetry}>{t("claim.file.retry")}</Button>
          ) : null}
          <Button
            ref={removeRef}
            type="button"
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label={row.status === "uploading" ? t("claim.file.cancelAria", { name: row.name }) : t("claim.removeFileAria", { name: row.name })}
            onClick={onRemove}
          >
            <X className="size-4" aria-hidden />
          </Button>
        </div>
      </div>
      {row.status === "uploading" ? (
        <div role="progressbar" aria-label={uploadingLabel} aria-valuetext={uploadingLabel} className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-foreground/60 motion-reduce:animate-none" />
        </div>
      ) : null}
    </div>
  );
}
