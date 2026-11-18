"use client";

import { RouteError } from "@/components/shared/route-error";

/** Keeps the settings header and tabs on screen when one settings section fails. */
export default function SettingsError({ error, retry }: { error: unknown; retry: () => void }) {
  return <RouteError error={error} retry={retry} className="mt-8" />;
}
