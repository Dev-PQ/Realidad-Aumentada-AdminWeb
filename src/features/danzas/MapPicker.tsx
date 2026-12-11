import * as React from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { Loader2, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

// Mapa base OpenStreetMap + buscador Nominatim (sin API key). Nominatim pide
// uso moderado: la busqueda se dispara solo con Enter / boton, no al teclear.
const NOMINATIM = "https://nominatim.openstreetmap.org"

interface Place {
  display_name: string
  lat: string
  lon: string
}

export interface MapPoint {
  id: string
  lat: number
  lng: number
  label?: string | null
}

function pin(color: string) {
  return L.divIcon({
    className: "",
    iconSize: [26, 34],
    iconAnchor: [13, 34],
    html: `<svg width="26" height="34" viewBox="0 0 26 34" xmlns="http://www.w3.org/2000/svg">
      <path d="M13 0C5.8 0 0 5.8 0 13c0 9.5 13 21 13 21s13-11.5 13-21C26 5.8 20.2 0 13 0z" fill="${color}" stroke="white" stroke-width="2"/>
      <circle cx="13" cy="13" r="4.5" fill="white"/></svg>`,
  })
}

const ACTIVE = pin("#1470b0")
const OTHER = pin("#64748b")

interface Props {
  // punto que se edita (selector); si falta, el mapa es solo de lectura
  value?: { lat: number; lng: number }
  onPick?: (lat: number, lng: number, label?: string) => void
  // otros puntos de la danza, como referencia
  others?: MapPoint[]
  onSelectOther?: (id: string) => void
  height?: number
  search?: boolean
}

export function MapPicker({ value, onPick, others = [], onSelectOther, height = 320, search }: Props) {
  const el = React.useRef<HTMLDivElement>(null)
  const map = React.useRef<L.Map | null>(null)
  const marker = React.useRef<L.Marker | null>(null)
  const layer = React.useRef<L.LayerGroup | null>(null)
  const onPickRef = React.useRef(onPick)
  const onSelectRef = React.useRef(onSelectOther)
  onPickRef.current = onPick
  onSelectRef.current = onSelectOther

  const [query, setQuery] = React.useState("")
  const [results, setResults] = React.useState<Place[]>([])
  const [searching, setSearching] = React.useState(false)
  const [noResults, setNoResults] = React.useState(false)

  // Reverse geocoding para sugerir la referencia al marcar un punto.
  async function reverse(lat: number, lng: number) {
    try {
      const res = await fetch(`${NOMINATIM}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=es`)
      const data = await res.json()
      return (data?.display_name as string | undefined) ?? undefined
    } catch {
      return undefined
    }
  }

  async function pick(lat: number, lng: number, label?: string) {
    const name = label ?? (await reverse(lat, lng))
    onPickRef.current?.(lat, lng, name)
  }

  // Inicializacion unica
  React.useEffect(() => {
    if (!el.current || map.current) return
    const m = L.map(el.current, { zoomControl: true }).setView(
      value ? [value.lat, value.lng] : [-13.517, -71.9782],
      value ? 16 : 13
    )
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(m)
    layer.current = L.layerGroup().addTo(m)

    if (onPickRef.current) {
      m.on("click", (e: L.LeafletMouseEvent) => pick(e.latlng.lat, e.latlng.lng))
    }
    // El mapa vive dentro de un dialogo animado: recalcula tamaño al cambiar.
    const ro = new ResizeObserver(() => m.invalidateSize())
    ro.observe(el.current)
    map.current = m
    return () => {
      ro.disconnect()
      m.remove()
      map.current = null
      marker.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Marcador editable
  React.useEffect(() => {
    const m = map.current
    if (!m) return
    if (!value || !onPickRef.current) {
      marker.current?.remove()
      marker.current = null
      return
    }
    const pos: L.LatLngExpression = [value.lat, value.lng]
    if (!marker.current) {
      marker.current = L.marker(pos, { icon: ACTIVE, draggable: true, zIndexOffset: 1000 }).addTo(m)
      marker.current.on("dragend", () => {
        const p = marker.current!.getLatLng()
        pick(p.lat, p.lng)
      })
    } else {
      marker.current.setLatLng(pos)
    }
    if (!m.getBounds().contains(pos)) m.panTo(pos)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.lat, value?.lng])

  // Otros puntos
  React.useEffect(() => {
    const g = layer.current
    const m = map.current
    if (!g || !m) return
    g.clearLayers()
    others.forEach((p) => {
      const mk = L.marker([p.lat, p.lng], { icon: onPick ? OTHER : ACTIVE, title: p.label ?? p.id })
      mk.bindTooltip(p.label ? `${p.id} — ${p.label}` : p.id)
      mk.on("click", () => onSelectRef.current?.(p.id))
      mk.addTo(g)
    })
    // Vista solo lectura: encuadra todos los puntos.
    if (!onPick && others.length) {
      m.fitBounds(L.latLngBounds(others.map((p) => [p.lat, p.lng] as [number, number])), {
        padding: [40, 40],
        maxZoom: 16,
      })
    }
  }, [others, onPick])

  async function runSearch(e?: React.SyntheticEvent) {
    e?.preventDefault()
    e?.stopPropagation()
    const q = query.trim()
    if (!q) return
    setSearching(true)
    setNoResults(false)
    try {
      const res = await fetch(
        `${NOMINATIM}/search?format=jsonv2&limit=6&accept-language=es&q=${encodeURIComponent(q)}`
      )
      const data: Place[] = await res.json()
      setResults(data)
      setNoResults(data.length === 0)
    } catch {
      setResults([])
      setNoResults(true)
    } finally {
      setSearching(false)
    }
  }

  function choose(p: Place) {
    const lat = Number(p.lat)
    const lng = Number(p.lon)
    map.current?.flyTo([lat, lng], 17, { duration: 0.8 })
    pick(lat, lng, p.display_name)
    setResults([])
  }

  return (
    <div className="flex flex-col gap-2">
      {search && (
        <div className="relative">
          <div className="flex gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runSearch(e)}
              placeholder="Buscar lugar, calle o plaza… (Enter)"
            />
            <Button type="button" variant="outline" onClick={runSearch} disabled={searching}>
              {searching ? <Loader2 className="animate-spin" /> : <Search />}
            </Button>
          </div>
          {(results.length > 0 || noResults) && (
            <ul className="absolute inset-x-0 top-full z-[1000] mt-1 max-h-56 overflow-auto rounded-md border bg-popover text-sm shadow-lg">
              {noResults && <li className="px-3 py-2 text-muted-foreground">Sin resultados.</li>}
              {results.map((p, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => choose(p)}
                    className="w-full px-3 py-2 text-left hover:bg-accent"
                  >
                    {p.display_name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div
        ref={el}
        style={{ height }}
        className="relative z-0 w-full overflow-hidden rounded-lg border"
      />
      {onPick && (
        <p className="text-xs text-muted-foreground">
          Haz clic en el mapa o arrastra el marcador para fijar el punto.
        </p>
      )}
    </div>
  )
}
