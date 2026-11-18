"use client";

import { ActionForm } from "@/components/shared/action-form";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { CircleAlert, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/shared/card";
import { Disclosure } from "@/components/shared/disclosure";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { CSV_COLUMNS } from "../csv";
import { commitImport, previewImport } from "../import-actions";
import { useT } from "@/i18n/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusPill } from "@/components/shared/status-pill";

/** A header row with every column the import reads, plus one example row. Built here so it never drifts from CSV_COLUMNS. */
const EXAMPLE: Partial<Record<(typeof CSV_COLUMNS)[number], string>> = {
  full_name: "Ana Souza",
  email: "ana@example.com",
  headline: "Senior Product Designer",
  skills: "Figma;Design systems",
  languages: "English;Portuguese",
  city: "Toronto",
  region: "ON",
  country: "CA",
  work_arrangements: "remote;hybrid",
};
const TEMPLATE_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent(`${CSV_COLUMNS.join(",")}\n${CSV_COLUMNS.map((c) => EXAMPLE[c] ?? "").join(",")}\n`)}`;

/** Puts <code> around the {example}/{required} slots of a hint. */
function withCode(text: string) {
  return text
    .split(/(\{example\}|\{required\})/)
    .map((part, i) =>
      part === "{example}" ? <code key={i}>TypeScript;React</code> : part === "{required}" ? <code key={i}>full_name</code> : part,
    );
}

export function ImportWizard({ orgSlug }: { orgSlug: string }) {
  const [preview, previewAction] = useActionState(previewImport.bind(null, orgSlug), null);
  const [commit, commitAction] = useActionState(commitImport.bind(null, orgSlug), null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const data = preview?.ok ? preview.data : undefined;
  const t = useT("candidates");

  if (commit?.ok) {
    return (
      <Panel className="grid gap-4 p-6">
        <FormMessage state={commit} />
        <div className="flex gap-2">
          <Button asChild><Link href={`/workspace/${orgSlug}/candidates?status=draft`}>{t("import.reviewDrafts")}</Link></Button>
          <Button variant="outline" onClick={() => window.location.reload()}>{t("import.another")}</Button>
        </div>
      </Panel>
    );
  }

  return (
    <div className="grid gap-6">
      <Panel className="grid gap-4 p-6">
        <ActionForm action={previewAction} className="grid gap-3">
          <label htmlFor="file" className="text-sm font-medium">{t("import.fileLabel")}</label>
          <Input ref={fileRef} id="file" name="file" type="file" accept=".csv,text/csv" required onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)} />
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>{withCode(t("import.columnsHint"))}</span>
            <a href={TEMPLATE_HREF} download="candidates-template.csv" className="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 hover:underline">
              <Download className="size-3.5" aria-hidden /> {t("import.template")}
            </a>
          </p>
          <Disclosure summary={t("import.columnsMore")}>
            {withCode(t("import.columnsDetail", { columns: CSV_COLUMNS.join(", ") }))}
          </Disclosure>
          {preview && !preview.ok ? <FormMessage state={preview} /> : null}
          <SubmitButton variant="secondary" className="justify-self-start" pendingLabel={t("import.validating")}>{t("import.preview")}</SubmitButton>
        </ActionForm>
      </Panel>

      {data ? (
        <Panel className="grid gap-4 p-6">
          <div className="flex flex-wrap gap-3 text-sm">
            <StatusPill tone="success" label={t("import.ready", { count: data.valid })} />
            <StatusPill tone="danger" icon={CircleAlert} label={t("import.needAttention", { count: data.invalid })} />
            {data.duplicates ? <StatusPill tone="warning" icon={Copy} label={t("import.duplicates", { count: data.duplicates })} /> : null}
          </div>
          {/* The scroll box is the table's own container, so the sticky header sticks to it. */}
          <Table variant="panel" className="min-w-[640px]" containerClassName="max-h-[420px] overflow-auto rounded-2xl border border-border">
            <caption className="sr-only">{t("import.caption")}</caption>
            <TableHeader className="sticky top-0 bg-card">
              <TableRow>
                <TableHead scope="col" className="px-4 py-2">{t("import.columns.line")}</TableHead>
                <TableHead scope="col" className="px-4 py-2">{t("import.columns.name")}</TableHead>
                <TableHead scope="col" className="px-4 py-2">{t("import.columns.headline")}</TableHead>
                <TableHead scope="col" className="px-4 py-2">{t("import.columns.result")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rows.map((r) => (
                <TableRow key={r.line} className="align-top hover:bg-transparent">
                  <TableCell className="px-4 py-2 align-top tabular-nums text-muted-foreground">{r.line}</TableCell>
                  <TableCell className="px-4 py-2 align-top">{r.values.full_name || "—"}</TableCell>
                  <TableCell className="px-4 py-2 align-top text-muted-foreground">{r.values.headline || "—"}</TableCell>
                  <TableCell className="px-4 py-2 align-top">
                    {r.errors.length ? (
                      <ul className="grid gap-0.5 text-danger">{r.errors.map((e) => <li key={e}>{e}</li>)}</ul>
                    ) : (
                      <span className="text-success">{t("import.rowReady")}</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ActionForm
            action={(fd) => {
              const f = fileRef.current?.files?.[0];
              if (f) fd.set("file", f);
              return commitAction(fd);
            }}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <input type="hidden" name="checksum" value={data.checksum} />
            <p className="text-sm text-muted-foreground">
              {fileName ? t("import.fileNamePrefix", { name: fileName }) : ""}
              {t("import.skipNote")}
            </p>
            {commit && !commit.ok ? <FormMessage state={commit} /> : null}
            <SubmitButton disabled={data.valid === 0} pendingLabel={t("import.importing")}>{t("import.submit", { count: data.valid })}</SubmitButton>
          </ActionForm>
        </Panel>
      ) : null}
    </div>
  );
}
