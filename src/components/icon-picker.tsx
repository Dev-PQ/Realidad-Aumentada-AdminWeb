import * as React from "react"
import { Search, X } from "lucide-react"

import { ICON_NAMES, getIconComponent } from "@/lib/icons"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

// Cuantos iconos se muestran sin buscar -- lucide-react trae ~1750, mostrar
// todos de entrada seria lento y poco usable. Con texto se filtra sobre el
// catalogo completo.
const DEFAULT_VISIBLE = 60
const MAX_RESULTS = 150

export function IconPicker({
  value,
  onChange,
}: {
  value: string | null
  onChange: (name: string | null) => void
}) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")

  const SelectedIcon = getIconComponent(value)

  const q = query.trim().toLowerCase()
  const results = q
    ? ICON_NAMES.filter((name) => name.toLowerCase().includes(q)).slice(0, MAX_RESULTS)
    : ICON_NAMES.slice(0, DEFAULT_VISIBLE)

  function pick(name: string) {
    onChange(name)
    setOpen(false)
    setQuery("")
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm"
      >
        {SelectedIcon ? (
          <SelectedIcon size={16} className="shrink-0" />
        ) : (
          <span className="size-4 shrink-0 rounded border border-dashed border-muted-foreground/40" />
        )}
        <span className={cn("flex-1 text-left", !value && "text-muted-foreground")}>
          {value || "Sin icono"}
        </span>
        {value && (
          <span
            role="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation()
              onChange(null)
            }}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <X size={14} />
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover p-2 text-popover-foreground shadow-md">
            <div className="relative mb-2">
              <Search
                size={14}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar icono…"
                className="pl-7"
              />
            </div>
            <div className="grid max-h-56 grid-cols-8 gap-1 overflow-y-auto">
              {results.map((name) => {
                const Icon = getIconComponent(name)
                if (!Icon) return null
                return (
                  <button
                    key={name}
                    type="button"
                    title={name}
                    onClick={() => pick(name)}
                    className={cn(
                      "flex items-center justify-center rounded-md p-2 hover:bg-accent",
                      value === name && "bg-accent"
                    )}
                  >
                    <Icon size={16} />
                  </button>
                )
              })}
              {results.length === 0 && (
                <p className="col-span-8 py-4 text-center text-xs text-muted-foreground">
                  Sin resultados
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
