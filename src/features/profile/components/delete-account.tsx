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
import { deleteOwnAccount } from "../actions";
import { Alert } from "@/components/ui/alert";

type OrgRef = { slug: string; name: string };
export type AccountDeletionBlockers = { lastAdminOf: OrgRef[]; openObligationsIn: OrgRef[]; platformAdmin: boolean };

const ERROR_CODES = ["confirm_mismatch", "last_admin", "open_obligations", "platform_admin"] as const;
type ErrorCode = (typeof ERROR_CODES)[number] | "unknown";

/** Contract: `{ ok: false, error: <code> }`; also accept a `code` field in case the result carries one. */
function errorCodeOf(result: unknown): ErrorCode {
  const r = (result ?? {}) as { error?: unknown; code?: unknown };
  const candidate = [r.code, r.error].find((v): v is string => typeof v === "string" && (ERROR_CODES as readonly string[]).includes(v));
  return (candidate as ErrorCode | undefined) ?? "unknown";
}

/** Danger zone at the bottom of the profile page (self-account-deletion AC 1–4). */
export function DeleteAccountZone({ email, blockers }: { email: string; blockers: AccountDeletionBlockers }) {
  const t = useT("profile");
  const blocked = blockers.platformAdmin || blockers.lastAdminOf.length > 0 || blockers.openObligationsIn.length > 0;

  return (
    <section aria-labelledby="delete-account-title" className="rounded-3xl border border-danger/40 bg-card p-5 shadow-card">
      <h2 id="delete-account-title" className="text-lg font-semibold text-danger">{t("deleteAccount.title")}</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("deleteAccount.description")}</p>

      {blocked ? (
        <Alert tone="danger" role="status" icon={TriangleAlert} title={t("deleteAccount.blocked.title")} className="mt-4 px-4" contentClassName="gap-2">
          <ul className="grid list-disc gap-1.5 pl-3">
            {blockers.platformAdmin ? <li>{t("deleteAccount.blocked.platformAdmin")}</li> : null}
            {blockers.lastAdminOf.map((org) => (
              <li key={`admin-${org.slug}`}>
                {t("deleteAccount.blocked.lastAdmin", { org: org.name })}{" "}
                <Link href={`/workspace/${encodeURIComponent(org.slug)}/settings/team`} className="font-medium underline underline-offset-4">
                  {t("deleteAccount.blocked.openTeam")}
                </Link>
              </li>
            ))}
            {blockers.openObligationsIn.map((org) => (
              <li key={`open-${org.slug}`}>{t("deleteAccount.blocked.openObligations", { org: org.name })}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      <div className="mt-4">
        {blocked ? (
          <Button variant="destructive" disabled>{t("deleteAccount.trigger")}</Button>
        ) : (
          <DeleteAccountDialog email={email} />
        )}
      </div>
    </section>
  );
}

function DeleteAccountDialog({ email }: { email: string }) {
  const t = useT("profile");
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const matches = typed.trim() === email;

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
        const result = await deleteOwnAccount({ confirmEmail: typed.trim() });
        if (result.ok) {
          // Full navigation: the session is gone, so nothing from the workspace should stay in memory.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intentional hard reload after sign-out
          window.location.href = "/?account=deleted";
          return;
        }
        setError(t(`deleteAccount.errors.${errorCodeOf(result)}`));
      } catch {
        setError(t("deleteAccount.errors.unknown"));
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="destructive">{t("deleteAccount.trigger")}</Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{t("deleteAccount.dialog.title")}</DialogTitle>
          <DialogDescription>{t("deleteAccount.dialog.description")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 text-sm">
          <div>
            <p className="font-medium">{t("deleteAccount.dialog.deletedTitle")}</p>
            <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-muted-foreground">
              <li>{t("deleteAccount.dialog.deleted.profile")}</li>
              <li>{t("deleteAccount.dialog.deleted.login")}</li>
              <li>{t("deleteAccount.dialog.deleted.access")}</li>
              <li>{t("deleteAccount.dialog.deleted.personal")}</li>
              <li>{t("deleteAccount.dialog.deleted.soleOrg")}</li>
            </ul>
          </div>
          <div>
            <p className="font-medium">{t("deleteAccount.dialog.keptTitle")}</p>
            <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-muted-foreground">
              <li>{t("deleteAccount.dialog.kept.history")}</li>
              <li>{t("deleteAccount.dialog.kept.records")}</li>
              <li>{t("deleteAccount.dialog.kept.ownership")}</li>
            </ul>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor={inputId} className="text-sm font-medium">{t("deleteAccount.dialog.confirmLabel", { email })}</Label>
            <Input
              id={inputId}
              type="email"
              autoComplete="off"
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
            <Button variant="outline" disabled={pending}>{t("deleteAccount.dialog.cancel")}</Button>
          </DialogClose>
          <Button variant="destructive" onClick={confirm} disabled={!matches || pending} aria-busy={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {pending ? t("deleteAccount.dialog.deleting") : t("deleteAccount.dialog.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
