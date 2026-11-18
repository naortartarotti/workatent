"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

/**
 * Shared body of the route error boundaries (error.tsx). Logs only the digest, explains a missing
 * permission differently (no retry: retrying won't grant it) and otherwise offers "Try again",
 * which re-fetches the segment (`retry`) instead of only re-rendering it.
 */
export function RouteError({ error, retry, forbiddenAware = true, className }: { error: unknown; retry: () => void; forbiddenAware?: boolean; className?: string }) {
  const t = useT("errors");
  const err = error instanceof Error ? (error as Error & { digest?: string }) : null;
  const digest = err?.digest;
  useEffect(() => {
    console.error(JSON.stringify({ evt: "ui.error", digest }));
  }, [digest]);
  const forbidden = forbiddenAware && !!err && (err.name === "AuthorizationError" || err.message.includes("permission"));
  return (
    <div role="alert" className={cn("mx-auto mt-16 max-w-md px-4 text-center", className)}>
      <h1 className="text-xl font-semibold">{forbidden ? t("page.forbiddenTitle") : t("page.title")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {forbidden ? t("page.forbiddenBody") : t("page.body")}
        {digest ? <span className="mt-1 block font-mono text-xs">{t("page.ref", { digest })}</span> : null}
      </p>
      {!forbidden ? <Button className="mt-6" onClick={() => retry()}>{t("page.tryAgain")}</Button> : null}
    </div>
  );
}
