import * as React from "react"

import { cn } from "@/lib/utils"

export interface Stat {
  label: string
  value: React.ReactNode
  className?: string
}

const GRID_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
}

export function StatsRow({ stats }: { stats: Stat[] }) {
  const gridCols = GRID_COLS[stats.length] ?? "grid-cols-2 sm:grid-cols-4"
  return (
    <div className={cn("grid gap-3", gridCols)}>
      {stats.map((s) => (
        <div key={s.label} className="rounded-xl border bg-card p-4 shadow-sm">
          <p className="mb-1 text-xs text-muted-foreground">{s.label}</p>
          <p className={cn("text-2xl font-bold", s.className)}>{s.value}</p>
        </div>
      ))}
    </div>
  )
}
