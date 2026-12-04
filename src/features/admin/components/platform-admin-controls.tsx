"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck, ShieldOff, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
import { invitePlatformAdmin, setPlatformAdmin } from "../actions";

/** Platform admin: grant or remove the platform admin role for another user (confirmation dialog). */
export function PlatformAdminToggle({ userId, name, isAdmin }: { userId: string; name: string; isAdmin: boolean }) {
  const t = useT("admin");
  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" variant="outline">
          {isAdmin ? <ShieldOff className="size-4" aria-hidden /> : <ShieldCheck className="size-4" aria-hidden />}
          {isAdmin ? t("users.platformAdmin.remove") : t("users.platformAdmin.make")}
        </Button>
      }
      title={isAdmin ? t("users.platformAdmin.removeTitle", { name }) : t("users.platformAdmin.makeTitle", { name })}
      description={isAdmin ? t("users.platformAdmin.removeDescription") : t("users.platformAdmin.makeDescription")}
      confirmLabel={isAdmin ? t("users.platformAdmin.remove") : t("users.platformAdmin.make")}
      destructive={isAdmin}
      onConfirm={() => setPlatformAdmin({ userId, isAdmin: !isAdmin })}
    />
  );
}

/** Platform admin: invite someone by email (promotes an existing account, or sends a Supabase invitation). */
export function InvitePlatformAdminDialog() {
  const t = useT("admin");
  const router = useRouter();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onOpenChange(next: boolean) {
    if (pending) return;
    setOpen(next);
    if (!next) {
      setEmail("");
      setError(null);
    }
  }

  function submit() {
    if (!email.trim() || pending) return;
    setError(null);
    startTransition(async () => {
      const result = await invitePlatformAdmin({ email: email.trim() });
      if (result.ok) {
        if (result.message) toast.success(result.message);
        setOpen(false);
        setEmail("");
        router.refresh();
        return;
      }
      setError(result.fieldErrors?.email?.[0] ?? result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <UserPlus className="size-4" aria-hidden />
          {t("users.platformAdmin.invite")}
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{t("users.platformAdmin.inviteTitle")}</DialogTitle>
          <DialogDescription>{t("users.platformAdmin.inviteDescription")}</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor={inputId}>{t("users.platformAdmin.emailLabel")}</Label>
            <Input
              id={inputId}
              type="email"
              autoComplete="off"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>{t("users.platformAdmin.cancel")}</Button>
            </DialogClose>
            <Button type="submit" disabled={!email.trim() || pending} aria-busy={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {pending ? t("users.platformAdmin.inviting") : t("users.platformAdmin.inviteSubmit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
