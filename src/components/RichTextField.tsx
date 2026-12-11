import * as React from "react"
import {
  Eraser,
  Eye,
  IndentDecrease,
  IndentIncrease,
  List,
  ListOrdered,
  Minus,
  Pencil,
  Pilcrow,
  Quote,
} from "lucide-react"

import { RichText } from "@/components/RichText"
import { cn } from "@/lib/utils"

const LIST_LINE = /^(\s*)([•◦▪‣\-–*]|(\d+)([.)]))\s+(.*)$/
const SEPARATOR = "──────────"

function lineRange(v: string, s: number, e: number): [number, number] {
  const start = v.lastIndexOf("\n", s - 1) + 1
  let end = v.indexOf("\n", e)
  if (end === -1) end = v.length
  return [start, end]
}

// Editor de texto plano con barra de formato: viñetas, numeracion, sangria,
// separadores, comillas, saltos de parrafo y vista previa. Enter dentro de una
// lista continua la lista; Enter en una viñeta vacia la termina.
export function RichTextField({
  id,
  value,
  onChange,
  minRows = 4,
  placeholder,
}: {
  id?: string
  value: string
  onChange: (v: string) => void
  minRows?: number
  placeholder?: string
}) {
  const ref = React.useRef<HTMLTextAreaElement>(null)
  const pending = React.useRef<[number, number] | null>(null)
  const [preview, setPreview] = React.useState(false)

  // Autoajuste de alto + restaurar seleccion tras una transformacion.
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight + 2, 380)}px`
    if (pending.current) {
      el.focus()
      el.setSelectionRange(pending.current[0], pending.current[1])
      pending.current = null
    }
  }, [value, preview])

  function commit(next: string, sel: [number, number]) {
    if (next === value) return
    pending.current = sel
    onChange(next)
  }

  // Aplica una transformacion a las lineas seleccionadas.
  function mapLines(fn: (lines: string[]) => string[]) {
    const el = ref.current
    if (!el) return
    const [s, e] = [el.selectionStart, el.selectionEnd]
    const [a, b] = lineRange(value, s, e)
    const out = fn(value.slice(a, b).split("\n")).join("\n")
    commit(value.slice(0, a) + out + value.slice(b), [a, a + out.length])
  }

  const strip = (l: string) => l.replace(/^(\s*)([•◦▪‣\-–*]|\d+[.)])\s+/, "$1")

  const bullet = () =>
    mapLines((ls) => {
      const all = ls.filter((l) => l.trim()).every((l) => /^\s*•\s/.test(l))
      return ls.map((l) => (!l.trim() ? l : all ? strip(l) : "• " + strip(l).trimStart()))
    })

  const numbered = () =>
    mapLines((ls) => {
      const all = ls.filter((l) => l.trim()).every((l) => /^\s*\d+[.)]\s/.test(l))
      let n = 0
      return ls.map((l) => (!l.trim() ? l : all ? strip(l) : `${++n}. ` + strip(l).trimStart()))
    })

  const indent = () =>
    mapLines((ls) => ls.map((l) => (l.trim() ? "  " + (/^\s*•\s/.test(l) ? l.replace("•", "◦") : l) : l)))
  const outdent = () =>
    mapLines((ls) =>
      ls.map((l) => {
        const o = l.replace(/^( {1,2}|\t)/, "")
        return /^◦\s/.test(o) ? o.replace("◦", "•") : o
      })
    )
  const clear = () => mapLines((ls) => ls.map((l) => strip(l).trimStart()))

  function insertAtLineEnd(text: string) {
    const el = ref.current
    if (!el) return
    const [, end] = lineRange(value, el.selectionStart, el.selectionEnd)
    const next = value.slice(0, end) + text + value.slice(end)
    const pos = end + text.length
    commit(next, [pos, pos])
  }

  function quote() {
    const el = ref.current
    if (!el) return
    const [s, e] = [el.selectionStart, el.selectionEnd]
    const sel = value.slice(s, e)
    commit(value.slice(0, s) + "«" + sel + "»" + value.slice(e), sel ? [s, e + 2] : [s + 1, s + 1])
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget
    const { selectionStart: s, selectionEnd: en } = el
    const [a, b] = lineRange(value, s, en)
    const line = value.slice(a, b)
    const m = line.match(LIST_LINE)

    if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey && s === en && m) {
      e.preventDefault()
      if (!m[5].trim()) {
        // viñeta vacia: termina la lista
        commit(value.slice(0, a) + value.slice(b), [a, a])
        return
      }
      const marker = m[3] ? `${Number(m[3]) + 1}${m[4]} ` : `${m[2]} `
      const ins = "\n" + m[1] + marker
      commit(value.slice(0, s) + ins + value.slice(s), [s + ins.length, s + ins.length])
    } else if (e.key === "Tab" && m) {
      e.preventDefault()
      if (e.shiftKey) outdent()
      else indent()
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b" && !e.shiftKey) {
      e.preventDefault()
      bullet()
    }
  }

  const tools: { icon: typeof List; title: string; run: () => void }[] = [
    { icon: List, title: "Viñetas (Ctrl+B)", run: bullet },
    { icon: ListOrdered, title: "Lista numerada", run: numbered },
    { icon: IndentIncrease, title: "Subnivel (Tab)", run: indent },
    { icon: IndentDecrease, title: "Quitar subnivel (Shift+Tab)", run: outdent },
    { icon: Minus, title: "Separador", run: () => insertAtLineEnd(`\n${SEPARATOR}\n`) },
    { icon: Pilcrow, title: "Salto de párrafo", run: () => insertAtLineEnd("\n\n") },
    { icon: Quote, title: "Comillas « »", run: quote },
    { icon: Eraser, title: "Quitar formato de lista", run: clear },
  ]

  return (
    <div className="overflow-hidden rounded-md border border-input shadow-sm focus-within:ring-1 focus-within:ring-ring">
      <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 px-1.5 py-1">
        {tools.map(({ icon: Icon, title, run }) => (
          <button
            key={title}
            type="button"
            title={title}
            disabled={preview}
            onMouseDown={(e) => e.preventDefault()} // no pierde la seleccion del textarea
            onClick={run}
            className="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-background hover:text-foreground disabled:opacity-40"
          >
            <Icon className="size-4" />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPreview((p) => !p)}
          className={cn(
            "ml-auto inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition",
            preview ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-background hover:text-foreground"
          )}
        >
          {preview ? <Pencil className="size-3.5" /> : <Eye className="size-3.5" />}
          {preview ? "Editar" : "Vista previa"}
        </button>
      </div>

      {preview ? (
        <div className="max-h-96 overflow-y-auto px-3 py-2 text-sm leading-relaxed" style={{ minHeight: `${minRows * 1.5}rem` }}>
          {value.trim() ? <RichText text={value} /> : <p className="text-muted-foreground">Nada que mostrar todavía.</p>}
        </div>
      ) : (
        <textarea
          id={id}
          ref={ref}
          rows={minRows}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          className="block w-full resize-none bg-transparent px-3 py-2 text-sm leading-relaxed outline-none placeholder:text-muted-foreground"
        />
      )}
      <div className="flex justify-between border-t bg-muted/20 px-3 py-1 text-[11px] text-muted-foreground">
        <span>Enter continúa la lista · Tab = subnivel · Ctrl+B = viñetas</span>
        <span className="tabular-nums">{value.length} caracteres</span>
      </div>
    </div>
  )
}
