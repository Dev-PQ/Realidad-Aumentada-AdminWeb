import { Search, X } from "lucide-react"

import { Input } from "@/components/ui/input"

export function SearchInput({
  value,
  onChange,
  placeholder,
  shown,
  total,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  // contador opcional de resultados
  shown?: number
  total?: number
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm">
      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="pl-9 pr-8"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Limpiar búsqueda"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      {shown != null && total != null && (
        <span className="ml-auto text-xs tabular-nums text-muted-foreground">
          {shown === total ? `${total} registro${total !== 1 ? "s" : ""}` : `${shown} de ${total}`}
        </span>
      )}
    </div>
  )
}
