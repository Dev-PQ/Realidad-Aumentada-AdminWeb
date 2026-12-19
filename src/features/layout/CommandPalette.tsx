import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { Compass, CornerDownLeft, Music4, Search } from "lucide-react"

import { listDanzas } from "@/api/danzas"
import { useAuth } from "@/auth/AuthContext"
import { buildMenuTree } from "@/lib/menu"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

interface Entry {
  key: string
  label: string
  hint: string
  to: string
  icon: React.ComponentType<{ className?: string }>
}

// Buscador global: Ctrl+K (o "/") para saltar a una pantalla o a una danza.
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate()
  const { session } = useAuth()
  const { data: danzas } = useQuery({ queryKey: ["danzas"], queryFn: listDanzas, enabled: open })
  const [q, setQ] = React.useState("")
  const [idx, setIdx] = React.useState(0)

  React.useEffect(() => {
    if (open) {
      setQ("")
      setIdx(0)
    }
  }, [open])

  const entries = React.useMemo<Entry[]>(() => {
    const pages: Entry[] = [{ key: "home", label: "Inicio", hint: "Panel", to: "/", icon: Compass }]
    buildMenuTree(session?.listMenu)?.forEach((g) =>
      g.children.forEach((c) =>
        c.comando
          ? pages.push({ key: `p${c.cod_Acceso}`, label: c.nombre_Acceso ?? c.descripcion ?? c.comando, hint: "Pantalla", to: c.comando, icon: Compass })
          : null
      )
    )
    const dz: Entry[] = (danzas ?? []).map((d) => ({
      key: `d${d.danzaID}`,
      label: d.nombre,
      hint: "Danza",
      to: `/danzas/${d.danzaID}`,
      icon: Music4,
    }))
    return [...pages, ...dz]
  }, [session, danzas])

  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  const results = React.useMemo(() => {
    const t = norm(q.trim())
    return (t ? entries.filter((e) => norm(e.label).includes(t)) : entries).slice(0, 30)
  }, [entries, q])

  function go(e: Entry) {
    onOpenChange(false)
    navigate(e.to)
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setIdx((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === "Enter" && results[idx]) {
      e.preventDefault()
      go(results[idx])
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent guardUnsaved={false} className="top-[20%] translate-y-0 gap-0 p-0 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Buscar</DialogTitle>
          <DialogDescription className="sr-only">Busca pantallas y danzas</DialogDescription>
        </DialogHeader>
        <div data-slot="palette-bar" className="flex items-center gap-2 border-b px-4">
          <Search className="size-4 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setIdx(0)
            }}
            onKeyDown={onKey}
            placeholder="Buscar pantalla o danza…"
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">Esc</kbd>
        </div>
        <ul className="max-h-80 overflow-auto p-2">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Sin resultados.</li>}
          {results.map((r, i) => (
            <li key={r.key}>
              <button
                type="button"
                onMouseEnter={() => setIdx(i)}
                onClick={() => go(r)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm",
                  i === idx ? "bg-primary/10 text-foreground" : "text-foreground/80"
                )}
              >
                <r.icon className="size-4 text-primary" />
                <span className="flex-1 truncate">{r.label}</span>
                <span className="text-xs text-muted-foreground">{r.hint}</span>
                {i === idx && <CornerDownLeft className="size-3.5 text-muted-foreground" />}
              </button>
            </li>
          ))}
        </ul>
        <DialogFooter className="flex-row justify-between py-3 text-xs text-muted-foreground sm:justify-between">
          <span>↑ ↓ para moverte · Enter para abrir</span>
          <span>Esc para cerrar</span>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
