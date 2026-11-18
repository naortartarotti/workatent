"use client"

import * as React from "react"
import { cn } from "cn"

/**
 * `variant="panel"` is the app's list-table look (the hand-rolled tables inside a `<Panel className="p-0">`):
 * muted left-aligned headers at px-5 py-3, cells at px-5 py-3.5 that wrap, soft row dividers and hover.
 * `stackOnMobile` turns each row into a card below `sm` (pure CSS): the header row is visually hidden and
 * every cell shows its `data-label` before its value. Give each `<TableCell>` a `data-label` (cells without
 * one span the full card width). Put min-widths behind `sm:` (e.g. `sm:min-w-[720px]`) when stacking.
 * Without these props the table looks exactly as before.
 */
type TableLook = { variant: "default" | "panel"; stack: boolean }
const TableLookContext = React.createContext<TableLook>({
  variant: "default",
  stack: false,
})

function Table({
  className,
  variant = "default",
  stackOnMobile = false,
  containerClassName,
  ...props
}: React.ComponentProps<"table"> & {
  variant?: "default" | "panel"
  /** Below `sm`, render rows as stacked cards labelled by each cell's `data-label`. */
  stackOnMobile?: boolean
  /** Classes for the horizontal-scroll wrapper. */
  containerClassName?: string
}) {
  const look = React.useMemo(
    () => ({ variant, stack: stackOnMobile }),
    [variant, stackOnMobile]
  )
  return (
    <TableLookContext.Provider value={look}>
      <div
        data-slot="table-container"
        className={cn("relative w-full overflow-x-auto", containerClassName)}
      >
        <table
          data-slot="table"
          data-variant={variant === "default" ? undefined : variant}
          data-stack={stackOnMobile || undefined}
          className={cn(
            "w-full caption-bottom text-sm",
            stackOnMobile && "max-sm:block",
            className
          )}
          {...props}
        />
      </div>
    </TableLookContext.Provider>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  const { variant, stack } = React.useContext(TableLookContext)
  return (
    <thead
      data-slot="table-header"
      className={cn(
        "[&_tr]:border-b",
        variant === "panel" &&
          "text-left text-muted-foreground [&_tr]:border-border [&_tr]:hover:bg-transparent",
        stack && "max-sm:sr-only",
        className
      )}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  const { stack } = React.useContext(TableLookContext)
  return (
    <tbody
      data-slot="table-body"
      className={cn(
        "[&_tr:last-child]:border-0",
        stack && "max-sm:block",
        className
      )}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  const { stack } = React.useContext(TableLookContext)
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        stack && "max-sm:block",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  const { variant, stack } = React.useContext(TableLookContext)
  return (
    <tr
      data-slot="table-row"
      className={cn(
        variant === "panel"
          ? "border-b border-border/60 transition-colors hover:bg-muted/40 data-[state=selected]:bg-muted"
          : "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        stack && "max-sm:block max-sm:py-2",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  const { variant } = React.useContext(TableLookContext)
  return (
    <th
      data-slot="table-head"
      className={cn(
        variant === "panel"
          ? "px-5 py-3 text-left align-middle font-medium"
          : "h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  const { variant, stack } = React.useContext(TableLookContext)
  return (
    <td
      data-slot="table-cell"
      className={cn(
        variant === "panel"
          ? "px-5 py-3.5 align-middle"
          : "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        stack &&
          "max-sm:flex max-sm:items-start max-sm:justify-between max-sm:gap-4 max-sm:px-4 max-sm:py-1.5 max-sm:whitespace-normal max-sm:before:shrink-0 max-sm:before:text-left max-sm:before:font-medium max-sm:before:text-muted-foreground max-sm:before:content-[attr(data-label)] max-sm:[&:not([data-label])]:block",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
