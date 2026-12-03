"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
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
import { adminDeleteUser } from "../actions";

/** Platform admin: delete another user's account (typed-email confirmation). */
export function DeleteUserDialog({ userId, email }: { userId: string; email: string }) {
  const t = useT("admin");
  const router = useRouter();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const matches = typed.trim().toLowerCase() === email.toLowerCase();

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
        const result = await adminDeleteUser({ userId, confirmEmail: typed.trim() });
        if (result.ok) {
          setOpen(false);
          setTyped("");
          toast.success(t("users.delete.success"));
          router.refresh();
          return;
        }
        setError(t(`users.delete.errors.${result.error}`));
      } catch {
        setError(t("users.delete.errors.unknown"));
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="text-danger hover:text-danger">
          <Trash2 className="size-4" aria-hidden />
          {t("users.delete.trigger")}
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{t("users.delete.title")}</DialogTitle>
          <DialogDescription>{t("users.delete.description", { email })}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 text-sm">
          <div>
            <p className="font-medium">{t("users.delete.deletedTitle")}</p>
            <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-muted-foreground">
              <li>{t("users.delete.deleted.profile")}</li>
              <li>{t("users.delete.deleted.login")}</li>
              <li>{t("users.delete.deleted.access")}</li>
              <li>{t("users.delete.deleted.soleOrg")}</li>
            </ul>
          </div>
          <div>
            <p className="font-medium">{t("users.delete.keptTitle")}</p>
            <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-muted-foreground">
              <li>{t("users.delete.kept.history")}</li>
              <li>{t("users.delete.kept.ownership")}</li>
            </ul>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor={inputId} className="text-sm font-medium">{t("users.delete.confirmLabel", { email })}</Label>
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
            <Button variant="outline" disabled={pending}>{t("users.delete.cancel")}</Button>
          </DialogClose>
          <Button variant="destructive" onClick={confirm} disabled={!matches || pending} aria-busy={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {pending ? t("users.delete.deleting") : t("users.delete.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
