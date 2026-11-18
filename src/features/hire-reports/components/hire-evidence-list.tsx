"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { useT } from "@/i18n/client";
import { getHireEvidenceFiles, removeHireEvidence, uploadHireEvidence } from "../actions";
import { HIRE_EVIDENCE_MAX_BYTES, HIRE_EVIDENCE_MIME, type HireEvidenceKind } from "../schemas";
import { EMPTY_UPLOADS, EvidenceUploader, useEvidenceUploads, type EvidenceUploadsState } from "./evidence-uploads";

export const HIRE_MAX_FILES = 5;

export type HireEvidenceState = EvidenceUploadsState;
export const EMPTY_EVIDENCE: HireEvidenceState = EMPTY_UPLOADS;

/** The shared uploader bound to the hire-evidence bucket and one purpose (`ownerKind`). */
export function useHireEvidenceUploads(orgSlug: string, referralId: string, kind: HireEvidenceKind, filedRef: RefObject<boolean>) {
  return useEvidenceUploads({
    upload: (file) => {
      const fd = new FormData();
      fd.set("file", file);
      return uploadHireEvidence(orgSlug, referralId, kind, null, fd);
    },
    list: () => getHireEvidenceFiles(orgSlug, referralId, kind),
    remove: (fileId) => void removeHireEvidence(orgSlug, { fileId }),
    filedRef,
    types: HIRE_EVIDENCE_MIME,
    maxBytes: HIRE_EVIDENCE_MAX_BYTES,
    maxFiles: HIRE_MAX_FILES,
  });
}

/**
 * N3 multi-file evidence list (contest, authorization check): label, one hint line, the shared uploader. Up to 5
 * files, PDF / PNG / JPEG, 10 MB each.
 */
export function HireEvidenceList({
  orgSlug,
  referralId,
  kind,
  label,
  hint,
  onChange,
  filedRef,
  error,
}: {
  orgSlug: string;
  referralId: string;
  kind: HireEvidenceKind;
  label: string;
  hint: string;
  onChange: (s: HireEvidenceState) => void;
  /** Set to true by the parent once the files are attached, so they aren't discarded on unmount. */
  filedRef: RefObject<boolean>;
  error?: string;
}) {
  const uid = useId();
  const uploads = useHireEvidenceUploads(orgSlug, referralId, kind, filedRef);
  const [pickError, setPickError] = useState<string | undefined>();
  const report = useRef(onChange);
  useEffect(() => { report.current = onChange; });
  useEffect(() => { report.current(uploads.state); }, [uploads.state]);

  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium" id={`${uid}-label`}>{label}</p>
      <p id={`${uid}-hint`} className="text-xs text-pretty text-muted-foreground">{hint}</p>
      <EvidenceUploader uploads={uploads} maxFiles={HIRE_MAX_FILES} labelId={`${uid}-label`} describedBy={`${uid}-hint`} error={pickError ?? error} onPickError={setPickError} />
    </div>
  );
}

/** The status line under a form's submit button while files block it (spec §2.5 item 8). */
export function useHireEvidenceBlockReason(s: HireEvidenceState): string | null {
  const t = useT("referrals");
  if (s.rejected) return t("hireReport.file.removeRejected");
  if (s.failed) return t("claim.file.retryOrRemove");
  if (s.notReady) return t("hireReport.file.waiting");
  return null;
}
