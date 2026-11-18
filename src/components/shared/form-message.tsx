import { CircleAlert, CircleCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import type { ActionResult } from "@/lib/actions/result";

export function FormMessage({ state }: { state: ActionResult<unknown> | null }) {
  if (!state) return null;
  if (state.ok && !state.message) return null;
  const ok = state.ok;
  return ok ? (
    <Alert tone="success" icon={CircleCheck}>
      <span>{state.message}</span>
    </Alert>
  ) : (
    <Alert tone="danger" icon={CircleAlert}>
      <span>{state.error}</span>
    </Alert>
  );
}
