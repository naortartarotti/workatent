"use client";

import { useState } from "react";
import { CircleCheck, X } from "lucide-react";
import { useT } from "@/i18n/client";

/** BR-9: shown on `/?account=deleted` after a self-service account deletion. Dismissing also cleans the URL. */
export function AccountDeletedNotice() {
  const t = useT("landing");
  const [open, setOpen] = useState(true);
  if (!open) return null;

  function dismiss() {
    setOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.delete("account");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }

  return (
    <div className="fixed inset-x-3 bottom-4 z-50 mx-auto max-w-lg sm:bottom-6">
      <div role="status" className="flex items-start gap-3 rounded-2xl border border-card-border bg-card px-4 py-3 text-sm text-card-foreground shadow-card">
        <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t("accountDeleted.title")}</p>
          <p className="mt-0.5 text-muted-foreground">{t("accountDeleted.body")}</p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="-m-2 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:size-8 sm:m-0"
        >
          <X className="size-4" aria-hidden />
          <span className="sr-only">{t("accountDeleted.dismiss")}</span>
        </button>
      </div>
    </div>
  );
}
