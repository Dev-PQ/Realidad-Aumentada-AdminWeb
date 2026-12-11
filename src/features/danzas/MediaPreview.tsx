import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { Box, Download, FileAudio, ImageOff, Loader2 } from "lucide-react"

import { API_BASE_URL, api, getToken } from "@/api/client"
import { formatBytes } from "@/lib/optimize-media"
import { cn } from "@/lib/utils"

// Descarga el archivo con el token (por si el endpoint requiere auth) y lo
// expone como object URL; react-query lo cachea para no repetir la descarga.
function useMediaBlob(multimediaID: number, enabled: boolean) {
  return useQuery({
    queryKey: ["multimedia-archivo", multimediaID],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await api.get<Blob>(`/api/Multimedia/Archivo/${multimediaID}`, {
        responseType: "blob",
      })
      return { url: URL.createObjectURL(data), type: data.type, size: data.size }
    },
  })
}

const ModelViewer3D = React.lazy(() => import("./ModelViewer3D"))

const isImageTipo = (t: string) => t === "ImagenCarrusel"
const isAudioTipo = (t: string) => t === "AudioQuechua" || t === "Musica"

// Peso del archivo guardado. Imagen/audio reutilizan el blob ya descargado
// para la miniatura; los modelos 3D (pesados) solo piden la cabecera.
export function MediaSize({
  multimediaID,
  tipo,
  hasFile,
}: {
  multimediaID: number
  tipo: string
  hasFile: boolean
}) {
  const viaBlob = hasFile && (isImageTipo(tipo) || isAudioTipo(tipo))
  const blob = useMediaBlob(multimediaID, viaBlob)
  const head = useQuery({
    queryKey: ["multimedia-peso", multimediaID],
    enabled: hasFile && !viaBlob,
    staleTime: 5 * 60_000,
    retry: false,
    // El endpoint solo acepta GET (HEAD da 405): se lee Content-Length de la
    // cabecera y se aborta antes de descargar el cuerpo (modelos de varios MB).
    queryFn: async () => {
      const ctrl = new AbortController()
      const token = getToken()
      const res = await fetch(`${API_BASE_URL}/api/Multimedia/Archivo/${multimediaID}`, {
        signal: ctrl.signal,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })
      const len = Number(res.headers.get("content-length"))
      ctrl.abort()
      return res.ok && len > 0 ? len : null
    },
  })
  if (!hasFile) return <span className="text-muted-foreground">—</span>
  const size = viaBlob ? blob.data?.size : head.data
  if (size == null) {
    return (blob.isLoading || head.isLoading) ? (
      <Loader2 className="size-3 animate-spin text-muted-foreground" />
    ) : (
      <span className="text-muted-foreground">—</span>
    )
  }
  return <span className="tabular-nums">{formatBytes(size)}</span>
}

interface Props {
  multimediaID: number
  tipo: string
  hasFile: boolean
  // data URL local (archivo recien elegido, aun sin guardar)
  localSrc?: string
  // vista previa mediana dentro del formulario
  large?: boolean
  // visor a pantalla amplia dentro del dialogo
  viewer?: boolean
  className?: string
}

export function MediaPreview({
  multimediaID,
  tipo,
  hasFile,
  localSrc,
  large,
  viewer,
  className,
}: Props) {
  const isImage = isImageTipo(tipo)
  const isAudio = isAudioTipo(tipo)
  const needsFetch = Boolean(
    hasFile && !localSrc && (isImage || viewer || (isAudio && large))
  )
  const { data, isLoading, isError } = useMediaBlob(multimediaID, needsFetch)
  const src = localSrc ?? data?.url

  const box = cn(
    "flex items-center justify-center overflow-hidden rounded-md border bg-muted text-muted-foreground",
    viewer ? "h-[65vh] w-full" : large ? "h-48 w-full" : "size-12 shrink-0",
    className
  )

  if (!hasFile && !localSrc) return <div className={box}><ImageOff className="size-4" /></div>
  if (isLoading) return <div className={box}><Loader2 className="size-4 animate-spin" /></div>
  if (isError) return <div className={box}><ImageOff className="size-4" /></div>

  if (isImage && src) {
    return (
      <div className={box}>
        <img
          src={src}
          alt=""
          loading="lazy"
          className={cn("size-full", viewer ? "object-contain" : "object-cover")}
        />
      </div>
    )
  }
  if (isAudio) {
    if ((large || viewer) && src) {
      return viewer ? (
        <div className="flex flex-col items-center gap-4 rounded-md border bg-muted p-8">
          <FileAudio className="size-12 text-muted-foreground" />
          <audio controls autoPlay src={src} className="w-full" />
        </div>
      ) : (
        <audio controls src={src} className="w-full" />
      )
    }
    return <div className={box}><FileAudio className="size-5" /></div>
  }
  // Modelo 3D (.glb/.gltf): visor interactivo con model-viewer.
  if (viewer && src) {
    return (
      <div className="flex flex-col gap-2">
        <React.Suspense
          fallback={
            <div className={box}>
              <Loader2 className="size-5 animate-spin" />
            </div>
          }
        >
          <ModelViewer3D src={src} />
        </React.Suspense>
        <a
          href={src}
          download
          className="inline-flex items-center gap-1.5 self-end text-xs text-primary underline"
        >
          <Download className="size-3.5" /> Descargar modelo
        </a>
      </div>
    )
  }
  return <div className={box}><Box className="size-5" /></div>
}
