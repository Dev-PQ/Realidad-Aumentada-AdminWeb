import { Check, X } from "lucide-react"

import type { CompletitudItem } from "@/lib/danza-estado"
import { cn } from "@/lib/utils"

export function CompletitudBar({
  pct,
  items,
  className,
  light,
}: {
  pct: number
  items?: CompletitudItem[]
  className?: string
  // sobre fondo oscuro (hero)
  light?: boolean
}) {
  const falta = items?.filter((i) => !i.ok).map((i) => i.label)
  const color = pct >= 85 ? "from-emerald-500 to-emerald-400" : pct >= 50 ? "from-[#1470b0] to-[#339fdf]" : "from-amber-500 to-amber-400"
  return (
    <div
      className={cn("flex min-w-28 flex-col gap-1", className)}
      title={falta?.length ? `Falta: ${falta.join(", ")}` : "Contenido completo"}
    >
      <div className="flex items-center justify-between text-[11px] font-medium tabular-nums">
        <span className={light ? "text-sky-100/70" : "text-muted-foreground"}>Contenido</span>
        <span className={light ? "text-white" : undefined}>{pct}%</span>
      </div>
      <div className={cn("h-1.5 overflow-hidden rounded-full", light ? "bg-white/15" : "bg-muted")}>
        <div className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-700", color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function CompletitudList({ items }: { items: CompletitudItem[] }) {
  return (
    <ul className="grid grid-cols-1 gap-1.5 text-sm">
      {items.map((i) => (
        <li key={i.key} className="flex items-center gap-2">
          <span
            className={cn(
              "grid size-4 place-items-center rounded-full",
              i.ok ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600"
            )}
          >
            {i.ok ? <Check className="size-3" /> : <X className="size-3" />}
          </span>
          <span className={i.ok ? "" : "text-muted-foreground"}>{i.label}</span>
        </li>
      ))}
    </ul>
  )
}
