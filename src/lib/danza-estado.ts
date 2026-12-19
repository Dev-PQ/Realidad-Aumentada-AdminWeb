import type { Danza, Multimedia, Ubicacion } from "@/api/types"

export interface CompletitudItem {
  key: string
  label: string
  ok: boolean
}

// Que le falta a una danza para estar "completa" en la app.
export function calcCompletitud(danza: Danza, media: Multimedia[], ubic: Ubicacion[]) {
  const has = (tipos: string[]) => media.some((m) => tipos.includes(m.tipo) && m.binArchivoDanza)
  const items: CompletitudItem[] = [
    { key: "desc", label: "Descripción", ok: !!danza.descripcion?.trim() },
    { key: "hist", label: "Historia", ok: !!danza.historia?.trim() },
    { key: "vest", label: "Vestimenta", ok: !!danza.vestimenta?.trim() },
    { key: "img", label: "Imágenes", ok: has(["ImagenCarrusel"]) },
    { key: "audio", label: "Audio / música", ok: has(["AudioQuechua", "Musica"]) },
    { key: "3d", label: "Modelo 3D", ok: has(["Modelo3D"]) },
    { key: "map", label: "Punto en el mapa", ok: ubic.length > 0 },
  ]
  const done = items.filter((i) => i.ok).length
  return { items, done, total: items.length, pct: Math.round((done / items.length) * 100) }
}

// Pendiente de sincronizar: nunca se sincronizo o se edito despues de la ultima sincronizacion.
// Los cambios en multimedia/puntos actualizan dateEdit con un trigger en la BD
// (sql/08 en el proyecto WebAPI).
export function isPendienteSync(d: Danza): boolean {
  if (d.estado !== "A") return false
  if (!d.fechaUltimaSincronizacion) return true
  const edit = d.dateEdit ?? d.dateNew
  return !!edit && new Date(edit).getTime() > new Date(d.fechaUltimaSincronizacion).getTime()
}
