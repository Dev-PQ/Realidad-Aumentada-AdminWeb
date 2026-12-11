// Optimizacion de archivos multimedia en el navegador, antes de subirlos.
// - Imagenes: se redimensionan (lado mayor <= MAX_IMAGE_SIDE) y se recodifican
//   a WebP. Si el resultado no pesa menos que el original, se conserva el original.
// - Audio / modelos 3D: no se recodifican (requeriria codecs pesados), solo se
//   validan contra un limite de tamano para no inflar la base de datos.

export const MAX_IMAGE_SIDE = 1600
const WEBP_QUALITY = 0.8

export const MAX_BYTES_BY_TIPO: Record<string, number> = {
  ImagenCarrusel: 10 * 1024 * 1024, // limite del original; se reduce al optimizar
  Modelo3D: 25 * 1024 * 1024,
  AudioQuechua: 10 * 1024 * 1024,
  Musica: 15 * 1024 * 1024,
}

export const ACCEPT_BY_TIPO: Record<string, string> = {
  ImagenCarrusel: "image/*",
  Modelo3D: ".glb,.gltf,.obj,.fbx,model/gltf-binary",
  AudioQuechua: "audio/*",
  Musica: "audio/*",
}

export interface OptimizedFile {
  base64: string
  contentType: string
  fileName: string
  originalSize: number
  finalSize: number
  optimized: boolean
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string).split(",")[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function resizeToWebp(file: File): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  return new Promise((resolve) => canvas.toBlob(resolve, "image/webp", WEBP_QUALITY))
}

export async function optimizeFile(file: File, tipo: string): Promise<OptimizedFile> {
  const limit = MAX_BYTES_BY_TIPO[tipo]
  if (limit && file.size > limit) {
    throw new Error(`El archivo pesa ${formatBytes(file.size)}; el maximo para ${tipo} es ${formatBytes(limit)}.`)
  }

  const isRaster = file.type.startsWith("image/") && !/svg|gif/.test(file.type)
  if (isRaster) {
    try {
      const blob = await resizeToWebp(file)
      if (blob && blob.size < file.size) {
        return {
          base64: await blobToBase64(blob),
          contentType: "image/webp",
          fileName: file.name.replace(/\.[^.]+$/, "") + ".webp",
          originalSize: file.size,
          finalSize: blob.size,
          optimized: true,
        }
      }
    } catch {
      // formato que el navegador no puede decodificar: se sube tal cual
    }
  }

  return {
    base64: await blobToBase64(file),
    contentType: file.type || "application/octet-stream",
    fileName: file.name,
    originalSize: file.size,
    finalSize: file.size,
    optimized: false,
  }
}
