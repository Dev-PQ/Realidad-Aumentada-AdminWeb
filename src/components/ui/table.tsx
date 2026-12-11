import * as React from "react"

import { cn } from "@/lib/utils"

// En pantallas chicas (< md) cada fila se apila como tarjeta; las etiquetas
// salen del texto de cada <th> (se copian a data-label de las celdas).
function Table({ className, ...props }: React.ComponentProps<"table">) {
  const ref = React.useRef<HTMLTableElement>(null)

  React.useEffect(() => {
    const table = ref.current
    if (!table) return
    const label = () => {
      const heads = Array.from(table.querySelectorAll("thead th")).map((th) => th.textContent?.trim() ?? "")
      table.querySelectorAll("tbody tr").forEach((tr) => {
        Array.from(tr.children).forEach((td, i) => {
          const l = heads[i] ?? ""
          if (td.getAttribute("data-label") !== l) td.setAttribute("data-label", l)
        })
      })
    }
    label()
    const mo = new MutationObserver(label)
    mo.observe(table, { childList: true, subtree: true, characterData: true })
    return () => mo.disconnect()
  }, [])

  return (
    <div className="relative w-full overflow-x-auto max-md:overflow-visible">
      <table
        ref={ref}
        data-slot="table"
        className={cn("w-full caption-bottom text-sm max-md:block", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("max-md:hidden bg-gradient-to-r from-sidebar/[0.10] via-sidebar/[0.05] to-sidebar/[0.02] [&_tr]:border-b [&_tr]:border-sidebar/20", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0 max-md:block max-md:space-y-3 max-md:p-3", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn("border-t bg-muted/50 font-medium", className)}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "max-md:block max-md:rounded-xl max-md:border max-md:bg-card max-md:p-1 max-md:shadow-sm border-b border-border/60 transition-all even:bg-sidebar/[0.025] hover:bg-primary/[0.07] hover:shadow-[inset_3px_0_0_0_var(--primary)] data-[state=selected]:bg-primary/10",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "px-4 py-3.5 text-left align-middle text-xs font-bold uppercase tracking-wider text-sidebar/80 dark:text-sky-200/80 [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn("px-4 py-2.5 align-middle [&:has([role=checkbox])]:pr-0 max-md:flex max-md:items-center max-md:justify-between max-md:gap-3 max-md:px-3 max-md:py-1.5 max-md:text-right max-md:before:shrink-0 max-md:before:text-left max-md:before:text-[11px] max-md:before:font-semibold max-md:before:uppercase max-md:before:tracking-wide max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]", className)}
      {...props}
    />
  )
}

function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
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
