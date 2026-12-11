import { useQuery } from "@tanstack/react-query"

import { api } from "@/api/client"
import { listCategorias, listDanzas, listMultimedia, listUbicaciones } from "@/api/danzas"
import type { Multimedia } from "@/api/types"

// Catalogo completo (danzas + multimedia + puntos + categorias) para vistas
// que cruzan datos: dashboard, tarjetas, completitud.
export function useCatalogo() {
  const danzas = useQuery({ queryKey: ["danzas"], queryFn: listDanzas })
  const multimedia = useQuery({ queryKey: ["multimedia"], queryFn: listMultimedia })
  const ubicaciones = useQuery({ queryKey: ["ubicaciones"], queryFn: listUbicaciones })
  const categorias = useQuery({ queryKey: ["categorias"], queryFn: listCategorias })
  return {
    danzas: danzas.data,
    multimedia: multimedia.data ?? [],
    ubicaciones: ubicaciones.data ?? [],
    categorias: categorias.data ?? [],
    isLoading: danzas.isLoading,
  }
}

export function coverOf(media: Multimedia[]): Multimedia | undefined {
  return media
    .filter((m) => m.tipo === "ImagenCarrusel" && m.binArchivoDanza)
    .sort((a, b) => a.orden - b.orden)[0]
}

// Imagen reducida por el backend (?w=) y cacheada; no baja el original.
export function useCover(multimediaID: number | undefined, width = 480) {
  return useQuery({
    queryKey: ["multimedia-cover", multimediaID, width],
    enabled: multimediaID != null,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await api.get<Blob>(`/api/Multimedia/Archivo/${multimediaID}`, {
        params: { w: width },
        responseType: "blob",
      })
      return URL.createObjectURL(data)
    },
  }).data
}
