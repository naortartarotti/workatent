import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

export function Panel({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-3xl border border-card-border bg-card p-5 shadow-card", className)} {...props} />;
}
