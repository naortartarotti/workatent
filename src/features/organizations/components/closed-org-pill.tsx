import { Ban } from "lucide-react";
import { StatusPill } from "@/components/shared/status-pill";
import { cn } from "@/lib/utils";

/** Small "Closed" marker next to a partner organization's name (organization-deletion BR-7). */
export function ClosedOrgPill({ label, className }: { label: string; className?: string }) {
  return <StatusPill tone="neutral" icon={Ban} label={label} className={cn("py-0.5 text-xs normal-case tracking-normal", className)} />;
}
