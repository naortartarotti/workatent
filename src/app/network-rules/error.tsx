"use client";

import { RouteError } from "@/components/shared/route-error";

export default function NetworkRulesError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main>
      <RouteError error={error} retry={retry} forbiddenAware={false} />
    </main>
  );
}
