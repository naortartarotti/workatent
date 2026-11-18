import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

const alertVariants = cva(
  "relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-4 py-3 text-sm has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground",
        destructive:
          "bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 [&>svg]:text-current",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export type AlertTone = "danger" | "warning" | "info" | "success" | "neutral"

/**
 * Surface (border + background) per tone. Shared with the full-width network `Banner` so an inline
 * message and a page banner of the same tone look alike. Spelled out in full for Tailwind.
 */
export const ALERT_TONE_SURFACE: Record<AlertTone, string> = {
  danger: "border-danger/30 bg-danger-soft",
  warning: "border-warning/30 bg-warning-soft",
  info: "border-info/30 bg-info-soft",
  success: "border-success/30 bg-success-soft",
  neutral: "border-border bg-muted/50",
}

/** Text / icon colour per tone. */
export const ALERT_TONE_TEXT: Record<AlertTone, string> = {
  danger: "text-danger",
  warning: "text-warning",
  info: "text-info",
  success: "text-success",
  neutral: "text-foreground",
}

type AlertProps = Omit<React.ComponentProps<"div">, "title"> &
  VariantProps<typeof alertVariants> & {
    /**
     * The inline-message look used across the app (soft tinted box, rounded-2xl). When set, `variant`
     * is ignored, children are wrapped in a content column (plain text is fine), and the default role
     * is `alert` for danger and `status` for every other tone (pass `role` to override; `role={undefined}`
 * for a static note that should not be a live region). `AlertTitle` / `AlertDescription` may be used as
 * children (e.g. to put a ref on the title).
     * Without `tone` the component behaves exactly as before (shadcn layout, role="alert").
     */
    tone?: AlertTone
    /** Leading icon (tone mode only). Rendered aria-hidden. */
    icon?: LucideIcon
    /** Bold first line (tone mode only). Wraps; never truncated. */
    title?: React.ReactNode
    /** Buttons / links below the message (tone mode only). */
    action?: React.ReactNode
    /** Extra classes for the content column (tone mode only), e.g. "gap-2". */
    contentClassName?: string
  }

function Alert({
  className,
  variant,
  tone,
  icon: Icon,
  title,
  action,
  contentClassName,
  children,
  ...props
}: AlertProps) {
  if (!tone) {
    return (
      <div
        data-slot="alert"
        role="alert"
        className={cn(alertVariants({ variant }), className)}
        {...props}
      >
        {children}
      </div>
    )
  }
  return (
    <div
      data-slot="alert"
      data-tone={tone}
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex w-full items-start gap-2 rounded-2xl border px-3.5 py-3 text-sm",
        ALERT_TONE_SURFACE[tone],
        ALERT_TONE_TEXT[tone],
        className
      )}
      {...props}
    >
      {Icon ? <Icon className="mt-0.5 size-4 shrink-0" aria-hidden /> : null}
      <div
        data-slot="alert-content"
        className={cn(
          // AlertTitle / AlertDescription work as children too: drop their shadcn grid column here.
          "grid min-w-0 flex-1 gap-1 [&>[data-slot]]:col-start-auto",
          contentClassName
        )}
      >
        {title ? (
          <p data-slot="alert-title" className="font-medium text-pretty">
            {title}
          </p>
        ) : null}
        {children}
        {action ? (
          <div
            data-slot="alert-action"
            className="mt-1 flex flex-wrap items-center gap-2"
          >
            {action}
          </div>
        ) : null}
      </div>
    </div>
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "col-start-2 grid justify-items-start gap-1 text-sm text-muted-foreground [&_p]:leading-relaxed",
        className
      )}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription }
