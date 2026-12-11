import * as React from "react"
import { ArrowDown, ArrowUp, ChevronsUpDown, Inbox, Search, X } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { TableHead } from "@/components/ui/table"
import type { SortDir } from "@/hooks/use-table-data"
import { cn } from "@/lib/utils"

// Marco de tarjeta para una tabla (borde, sombra y esquinas redondeadas).
export function TableCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card shadow-sm", className)}>{children}</div>
  )
}

// Barra superior: buscador con limpiar, contador de resultados y filtros/acciones.
export function TableToolbar({
  query,
  onQuery,
  placeholder = "Buscar…",
  shown,
  total,
  children,
}: {
  query: string
  onQuery: (v: string) => void
  placeholder?: string
  shown: number
  total: number
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative w-full max-w-xs">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder={placeholder}
          className="pl-9 pr-8"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Limpiar búsqueda"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      {children}
      <span className="ml-auto text-xs tabular-nums text-muted-foreground">
        {shown === total ? `${total} registro${total !== 1 ? "s" : ""}` : `${shown} de ${total}`}
      </span>
    </div>
  )
}

// Chip de filtro (p. ej. por tipo) con contador.
export function FilterChip({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  count?: number
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition",
        active
          ? "border-transparent bg-gradient-to-br from-[#1470b0] to-[#339fdf] text-white shadow-sm shadow-sky-500/30"
          : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
      )}
    >
      {children}
      {count != null && (
        <span className={cn("tabular-nums", active ? "text-white/80" : "text-muted-foreground/70")}>{count}</span>
      )}
    </button>
  )
}

// Encabezado de columna que ordena al hacer clic (asc -> desc -> sin orden).
export function SortHead({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: {
  label: string
  sortKey: string
  sort: { key: string; dir: SortDir } | null
  onSort: (key: string) => void
  className?: string
}) {
  const active = sort?.key === sortKey
  const Icon = !active ? ChevronsUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown
  return (
    <TableHead className={className} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "group inline-flex items-center gap-1 uppercase tracking-wide transition-colors hover:text-primary",
          active && "text-primary"
        )}
      >
        {label}
        <Icon className={cn("size-3.5", active ? "opacity-100" : "opacity-40 group-hover:opacity-80")} />
      </button>
    </TableHead>
  )
}

export function EmptyRow({
  colSpan,
  children,
  action,
}: {
  colSpan: number
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <tr className="max-md:block">
      <td colSpan={colSpan} className="px-4 py-12 text-center max-md:block">
        <div className="mx-auto flex max-w-xs flex-col items-center gap-3 text-sm text-muted-foreground">
          <span className="grid size-12 place-items-center rounded-2xl bg-muted">
            <Inbox className="size-6" />
          </span>
          <p>{children}</p>
          {action}
        </div>
      </td>
    </tr>
  )
}

// Filas "esqueleto" mientras carga una tabla.
export function SkeletonRows({ cols, rows = 4 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b max-md:block max-md:rounded-xl max-md:border max-md:p-3">
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className="px-4 py-3.5 max-md:block max-md:px-0 max-md:py-1">
              <Skeleton className={cn("h-4", c === 0 ? "w-3/4" : c === cols - 1 ? "w-8" : "w-1/2")} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
