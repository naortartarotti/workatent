"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useT } from "@/i18n/client";
import { deleteOrganization } from "../actions";
import { Alert } from "@/components/ui/alert";

export type OrganizationDeletionBlockers = { openObligations: { referrals: number; placements: number; disputes: number } };

const ERROR_CODES = ["confirm_mismatch", "not_admin", "open_obligations"] as const;
type ErrorCode = (typeof ERROR_CODES)[number] | "unknown";

/** Contract: `{ ok: false, error: <code> }`; also accept a `code` field in case the result carries one. */
function errorCodeOf(result: unknown): ErrorCode {
  const r = (result ?? {}) as { error?: unknown; code?: unknown };
  const candidate = [r.code, r.error].find((v): v is string => typeof v === "string" && (ERROR_CODES as readonly string[]).includes(v));
  return (candidate as ErrorCode | undefined) ?? "unknown";
}

/** Danger zone at the bottom of the organization settings page (organization-deletion AC 1–4). Org admins only. */
export function DeleteOrganizationZone({
  orgSlug,
  orgName,
  blockers,
}: {
  orgSlug: string;
  orgName: string;
  blockers: OrganizationDeletionBlockers;
}) {
  const t = useT("settings");
  const { referrals, placements, disputes } = blockers.openObligations;
  const blocked = referrals + placements + disputes > 0;

  return (
    <section aria-labelledby="delete-org-title" className="rounded-3xl border border-danger/40 bg-card p-5 shadow-card">
      <h2 id="delete-org-title" className="text-lg font-semibold text-danger">{t("deleteOrg.title")}</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("deleteOrg.description", { name: orgName })}</p>

      {blocked ? (
        <Alert tone="danger" role="status" icon={TriangleAlert} title={t("deleteOrg.blocked.title")} className="mt-4 px-4" contentClassName="gap-2">
          <p>{t("deleteOrg.blocked.body")}</p>
          <ul className="grid list-disc gap-1.5 pl-5">
            {referrals > 0 ? <li>{t("deleteOrg.blocked.referrals", { count: referrals })}</li> : null}
            {placements > 0 ? <li>{t("deleteOrg.blocked.placements", { count: placements })}</li> : null}
            {disputes > 0 ? <li>{t("deleteOrg.blocked.disputes", { count: disputes })}</li> : null}
          </ul>
          <p>
            <Link href={`/workspace/${encodeURIComponent(orgSlug)}/referrals`} className="font-medium underline underline-offset-4">
              {t("deleteOrg.blocked.openReferrals")}
            </Link>
          </p>
        </Alert>
      ) : null}

      <div className="mt-4">
        {blocked ? (
          <Button variant="destructive" disabled>{t("deleteOrg.trigger")}</Button>
        ) : (
          <DeleteOrganizationDialog orgSlug={orgSlug} orgName={orgName} />
        )}
      </div>
    </section>
  );
}

function DeleteOrganizationDialog({ orgSlug, orgName }: { orgSlug: string; orgName: string }) {
  const t = useT("settings");
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const matches = typed.trim() === orgSlug;

  function onOpenChange(next: boolean) {
    if (pending) return;
    setOpen(next);
    if (!next) {
      setTyped("");
      setError(null);
    }
  }

  function confirm() {
    if (!matches || pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await deleteOrganization({ orgSlug, confirmSlug: typed.trim() });
        if (result.ok) {
          // Full navigation: every membership is gone, so nothing from this workspace should stay in memory.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intentional hard reload after closing the org
          window.location.href = "/workspace";
          return;
        }
        setError(t(`deleteOrg.errors.${errorCodeOf(result)}`));
      } catch {
        setError(t("deleteOrg.errors.unknown"));
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="destructive">{t("deleteOrg.trigger")}</Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{t("deleteOrg.dialog.title", { name: orgName })}</DialogTitle>
          <DialogDescription>{t("deleteOrg.dialog.description")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 text-sm">
          <div>
            <p className="font-medium">{t("deleteOrg.dialog.deletedTitle")}</p>
            <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-muted-foreground">
              <li>{t("deleteOrg.dialog.deleted.access")}</li>
              <li>{t("deleteOrg.dialog.deleted.network")}</li>
              <li>{t("deleteOrg.dialog.deleted.records")}</li>
              <li>{t("deleteOrg.dialog.deleted.setup")}</li>
            </ul>
          </div>
          <div>
            <p className="font-medium">{t("deleteOrg.dialog.keptTitle")}</p>
            <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-muted-foreground">
              <li>{t("deleteOrg.dialog.kept.history")}</li>
              <li>{t("deleteOrg.dialog.kept.records")}</li>
              <li>{t("deleteOrg.dialog.kept.accounts")}</li>
            </ul>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor={inputId} className="text-sm font-medium">{t("deleteOrg.dialog.confirmLabel", { slug: orgSlug })}</Label>
            <Input
              id={inputId}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  confirm();
                }
              }}
              disabled={pending}
              aria-invalid={!!error}
              aria-describedby={error ? `${inputId}-error` : undefined}
            />
          </div>

          {error ? (
            <Alert tone="danger" id={`${inputId}-error`} className="py-2.5">
              {error}
            </Alert>
          ) : null}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={pending}>{t("deleteOrg.dialog.cancel")}</Button>
          </DialogClose>
          <Button variant="destructive" onClick={confirm} disabled={!matches || pending} aria-busy={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {pending ? t("deleteOrg.dialog.deleting") : t("deleteOrg.dialog.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
