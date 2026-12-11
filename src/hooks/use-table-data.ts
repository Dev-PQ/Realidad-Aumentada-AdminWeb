import * as React from "react"

export type SortDir = "asc" | "desc"

interface Options<T> {
  // texto en el que busca el filtro de cada fila
  searchText: (item: T) => string
  // columnas ordenables: clave -> valor comparable
  accessors?: Record<string, (item: T) => string | number>
  initialSort?: { key: string; dir: SortDir }
}

// Busqueda (sin acentos ni mayusculas) + orden por columna, sobre datos ya cargados.
export function useTableData<T>(items: T[], { searchText, accessors = {}, initialSort }: Options<T>) {
  const [query, setQuery] = React.useState("")
  const [sort, setSort] = React.useState<{ key: string; dir: SortDir } | null>(initialSort ?? null)

  const rows = React.useMemo(() => {
    const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    const q = norm(query.trim())
    let out = q ? items.filter((i) => norm(searchText(i)).includes(q)) : items.slice()
    const get = sort && accessors[sort.key]
    if (sort && get) {
      const f = sort.dir === "asc" ? 1 : -1
      out = out.sort((a, b) => {
        const x = get(a)
        const y = get(b)
        return (typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x).localeCompare(String(y), "es", { numeric: true })) * f
      })
    }
    return out
    // searchText/accessors se redefinen en cada render; items+query+sort bastan
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, query, sort])

  function toggleSort(key: string) {
    setSort((s) => (s?.key !== key ? { key, dir: "asc" } : s.dir === "asc" ? { key, dir: "desc" } : null))
  }

  return { rows, query, setQuery, sort, toggleSort, total: items.length }
}

// Solo orden por columna, para paginas que ya filtran con su propio buscador.
export function useSort<T>(items: T[], accessors: Record<string, (item: T) => string | number>) {
  const [sort, setSort] = React.useState<{ key: string; dir: SortDir } | null>(null)
  const rows = React.useMemo(() => {
    const get = sort && accessors[sort.key]
    if (!sort || !get) return items
    const f = sort.dir === "asc" ? 1 : -1
    return items.slice().sort((a, b) => {
      const x = get(a)
      const y = get(b)
      return (typeof x === "number" && typeof y === "number"
        ? x - y
        : String(x).localeCompare(String(y), "es", { numeric: true })) * f
    })
    // accessors se redefine en cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, sort])
  function toggleSort(key: string) {
    setSort((s) => (s?.key !== key ? { key, dir: "asc" } : s.dir === "asc" ? { key, dir: "desc" } : null))
  }
  return { rows, sort, toggleSort }
}
