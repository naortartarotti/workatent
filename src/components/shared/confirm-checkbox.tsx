import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { ReactNode } from "react";

/** A checkbox the user must tick to submit: posts "on" under `name`, with its error below. */
export function ConfirmCheckbox({ name, error, children }: { name: string; error?: string[]; children: ReactNode }) {
  const errorId = `${name}-error`;
  return (
    <div className="grid gap-1.5">
      <Label className="flex items-start gap-2.5 rounded-2xl bg-muted/50 p-3 leading-5 font-normal">
        <Checkbox name={name} aria-required aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} className="mt-0.5 bg-card" />
        <span className="text-sm">
          {children}
          <span className="text-danger" aria-hidden> *</span>
        </span>
      </Label>
      {error ? <p id={errorId} role="alert" className="text-xs font-medium text-danger">{error[0]}</p> : null}
    </div>
  );
}
