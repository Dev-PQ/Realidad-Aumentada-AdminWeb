import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { LayoutGrid, List, Loader2, Plus, UploadCloud } from "lucide-react"
import { toast } from "sonner"

import {
  deleteMultimedia,
  listMultimedia,
  nextMultimediaId,
  saveMultimedia,
} from "@/api/danzas"
import { extractErrorMessage } from "@/api/client"
import { MULTIMEDIA_TIPOS, type Multimedia } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useTableData } from "@/hooks/use-table-data"
import { EmptyRow, FilterChip, SortHead, TableCard, TableToolbar, SkeletonRows } from "@/components/maintenance/table-tools"
import { MediaPreview, MediaSize } from "./MediaPreview"
import { MultimediaGallery } from "./MultimediaGallery"
import { cn } from "@/lib/utils"
import { ACCEPT_BY_TIPO, formatBytes, optimizeFile } from "@/lib/optimize-media"
import { ConfirmDeleteButton } from "@/components/confirm-delete-button"
import { EditButton } from "@/components/edit-button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function MultimediaTab({ danzaID }: { danzaID: string }) {
  const queryClient = useQueryClient()
  const { data: all, isLoading } = useQuery({
    queryKey: ["multimedia"],
    queryFn: listMultimedia,
  })
  const items = (all ?? [])
    .filter((m) => m.danzaID === danzaID)
    .sort((a, b) => a.orden - b.orden)

  const [tipoFilter, setTipoFilter] = React.useState<string | null>(null)
  const table = useTableData(tipoFilter ? items.filter((m) => m.tipo === tipoFilter) : items, {
    searchText: (m) => `${m.tipo} ${m.url} ${m.descripcion ?? ""}`,
    accessors: {
      tipo: (m) => m.tipo,
      url: (m) => m.url,
      orden: (m) => m.orden,
    },
    initialSort: { key: "orden", dir: "asc" },
  })
  const rows = table.rows

  const [view, setViewState] = React.useState<"tabla" | "galeria">(() =>
    localStorage.getItem("danzas_mm_view") === "tabla" ? "tabla" : "galeria"
  )
  const setView = (v: "tabla" | "galeria") => {
    setViewState(v)
    localStorage.setItem("danzas_mm_view", v)
  }
  const fileRef = React.useRef<HTMLInputElement>(null)
  const [dragFiles, setDragFiles] = React.useState(false)
  const [uploading, setUploading] = React.useState(false)

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["multimedia"] })
    queryClient.invalidateQueries({ queryKey: ["multimedia-archivo"] })
    queryClient.invalidateQueries({ queryKey: ["multimedia-cover"] })
  }

  function inferTipo(f: File): string | null {
    const n = f.name.toLowerCase()
    if (f.type.startsWith("image/")) return "ImagenCarrusel"
    if (/\.(glb|gltf|obj|fbx)$/.test(n)) return "Modelo3D"
    if (f.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a)$/.test(n))
      return /(^|[_-])qu([_.-]|$)|quechua/.test(n) ? "AudioQuechua" : "Musica"
    return null
  }

  // Subida multiple (boton o arrastrando archivos): el tipo se deduce del archivo,
  // las imagenes se optimizan y cada archivo queda al final del orden.
  async function uploadMany(files: File[]) {
    if (!files.length || uploading) return
    setUploading(true)
    let nextId = nextMultimediaId(all ?? [])
    let nextOrden = items.length ? Math.max(...items.map((i) => i.orden)) + 1 : 0
    let ok = 0
    const tid = toast.loading(`Subiendo 0/${files.length}…`)
    for (const [i, f] of files.entries()) {
      const tipo = inferTipo(f)
      if (!tipo) {
        toast.error(`${f.name}: tipo de archivo no soportado`)
        continue
      }
      try {
        const out = await optimizeFile(f, tipo)
        await saveMultimedia({
          multimediaID: nextId++,
          danzaID,
          tipo,
          url: out.fileName,
          binArchivoDanza: true,
          descripcion: "",
          orden: nextOrden++,
          archivoDanza: out.base64,
          archivoContentType: out.contentType,
        })
        ok++
      } catch (err) {
        toast.error(`${f.name}: ${extractErrorMessage(err, err instanceof Error ? err.message : undefined)}`)
      }
      toast.loading(`Subiendo ${i + 1}/${files.length}…`, { id: tid })
    }
    if (ok) toast.success(`${ok} archivo${ok !== 1 ? "s" : ""} subido${ok !== 1 ? "s" : ""} — recuerda Sincronizar`, { id: tid })
    else toast.dismiss(tid)
    refresh()
    setUploading(false)
  }

  // Reordenar desde la galeria: se reasigna Orden y solo se guardan los que cambian
  // (sin enviar archivo: el backend conserva el binario).
  async function reorder(fromID: number, toID: number) {
    const list = items.slice()
    const from = list.findIndex((m) => m.multimediaID === fromID)
    const to = list.findIndex((m) => m.multimediaID === toID)
    if (from < 0 || to < 0) return
    const [moved] = list.splice(from, 1)
    list.splice(to, 0, moved)
    const changed = list
      .map((m, i) => ({ ...m, orden: i }))
      .filter((m) => m.orden !== items.find((x) => x.multimediaID === m.multimediaID)?.orden)
    queryClient.setQueryData<Multimedia[]>(["multimedia"], (old) =>
      old?.map((o) => changed.find((c) => c.multimediaID === o.multimediaID) ?? o)
    )
    try {
      for (const c of changed) await saveMultimedia(c)
      toast.success("Orden actualizado — recuerda Sincronizar")
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
    refresh()
  }

  const [open, setOpen] = React.useState(false)
  const [form, setForm] = React.useState<Multimedia>(() => empty(danzaID, all ?? []))
  const [viewing, setViewing] = React.useState<Multimedia | null>(null)
  const [processing, setProcessing] = React.useState(false)
  const [fileInfo, setFileInfo] = React.useState<string | null>(null)

  const saveMutation = useMutation({
    mutationFn: saveMultimedia,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["multimedia"] })
      queryClient.invalidateQueries({ queryKey: ["multimedia-archivo"] })
      toast.success("Archivo guardado — recuerda Sincronizar")
      setOpen(false)
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteMultimedia,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["multimedia"] })
      toast.success("Archivo eliminado")
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  function openCreate() {
    setForm(empty(danzaID, all ?? []))
    setFileInfo(null)
    setOpen(true)
  }

  function openEdit(m: Multimedia) {
    setForm(m)
    setFileInfo(null)
    setOpen(true)
  }

  function set<K extends keyof Multimedia>(key: K, value: Multimedia[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setProcessing(true)
    try {
      // Imagenes: se redimensionan y convierten a WebP. Audio/3D: solo se validan.
      // El backend espera solo el base64 (ASP.NET lo deserializa a byte[]).
      const out = await optimizeFile(file, form.tipo)
      setForm((prev) => ({
        ...prev,
        archivoDanza: out.base64,
        archivoContentType: out.contentType,
        binArchivoDanza: true,
        url: prev.url && prev.url !== file.name ? prev.url : out.fileName,
      }))
      setFileInfo(
        out.optimized
          ? `Optimizada: ${formatBytes(out.originalSize)} → ${formatBytes(out.finalSize)} (WebP)`
          : `Tamaño: ${formatBytes(out.finalSize)}`
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo procesar el archivo")
      e.target.value = ""
    } finally {
      setProcessing(false)
    }
  }

  const localSrc = form.archivoDanza
    ? `data:${form.archivoContentType ?? "application/octet-stream"};base64,${form.archivoDanza}`
    : undefined
  const isSaved = (all ?? []).some((m) => m.multimediaID === form.multimediaID)

  return (
    <div
      className="relative flex flex-col gap-4"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault()
          setDragFiles(true)
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragFiles(false)
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return
        e.preventDefault()
        setDragFiles(false)
        uploadMany(Array.from(e.dataTransfer.files))
      }}
    >
      {dragFiles && (
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-2xl border-2 border-dashed border-primary bg-primary/10 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-2 text-primary">
            <UploadCloud className="size-10" />
            <p className="text-sm font-semibold">Suelta los archivos para subirlos</p>
            <p className="text-xs">Imágenes, audio (.mp3) o modelos 3D (.glb)</p>
          </div>
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/*,audio/*,.glb,.gltf"
        className="hidden"
        onChange={(e) => {
          uploadMany(Array.from(e.target.files ?? []))
          e.target.value = ""
        }}
      />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? <Loader2 className="animate-spin" /> : <UploadCloud />} Subir varios
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" onClick={openCreate}>
              <Plus /> Nuevo archivo
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                saveMutation.mutate(form)
              }}
            >
              <DialogHeader>
                <DialogTitle>Imagen, modelo 3D o audio</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="tipo">Tipo</Label>
                  <Select value={form.tipo} onValueChange={(v) => set("tipo", v)}>
                    <SelectTrigger id="tipo">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MULTIMEDIA_TIPOS.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="url">Ruta / URL</Label>
                  <Input
                    id="url"
                    value={form.url}
                    onChange={(e) => set("url", e.target.value)}
                    placeholder="assets/images/alzados_1.jpg"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="archivo">Archivo</Label>
                  <Input
                    id="archivo"
                    type="file"
                    accept={ACCEPT_BY_TIPO[form.tipo]}
                    onChange={handleFile}
                    disabled={processing}
                  />
                  {processing && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2 className="size-3 animate-spin" /> Optimizando…
                    </p>
                  )}
                  {(localSrc || (form.binArchivoDanza && isSaved)) && (
                    <MediaPreview
                      large
                      multimediaID={form.multimediaID}
                      tipo={form.tipo}
                      hasFile={form.binArchivoDanza}
                      localSrc={localSrc}
                    />
                  )}
                  {form.archivoDanza ? (
                    <p className="text-xs text-muted-foreground">
                      {fileInfo ? `${fileInfo}. ` : ""}Listo para subir — se guarda al hacer clic en Guardar.
                    </p>
                  ) : (
                    form.binArchivoDanza &&
                    (all ?? []).some((m) => m.multimediaID === form.multimediaID) && (
                      <p className="text-xs text-muted-foreground">
                        Archivo actual (
                        <MediaSize
                          multimediaID={form.multimediaID}
                          tipo={form.tipo}
                          hasFile={form.binArchivoDanza}
                        />
                        ){" — "}déjalo vacío para conservarlo; solo se reemplaza si eliges uno nuevo.
                      </p>
                    )
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="descripcion">Descripción</Label>
                  <Input
                    id="descripcion"
                    value={form.descripcion ?? ""}
                    onChange={(e) => set("descripcion", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="orden">Orden</Label>
                  <Input
                    id="orden"
                    type="number"
                    value={form.orden}
                    onChange={(e) => set("orden", Number(e.target.value))}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={saveMutation.isPending || processing}>
                  {saveMutation.isPending && <Loader2 className="animate-spin" />}
                  Guardar
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <TableToolbar
        query={table.query}
        onQuery={table.setQuery}
        placeholder="Buscar por nombre, tipo o descripción…"
        shown={rows.length}
        total={items.length}
      >
        <div className="flex items-center gap-1 rounded-lg border bg-card p-1">
          {(
            [
              ["galeria", LayoutGrid, "Galería"],
              ["tabla", List, "Tabla"],
            ] as const
          ).map(([v, Icon, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              title={label}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition",
                view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              )}
            >
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <FilterChip active={tipoFilter === null} onClick={() => setTipoFilter(null)} count={items.length}>
            Todos
          </FilterChip>
          {MULTIMEDIA_TIPOS.map((t) => (
            <FilterChip
              key={t}
              active={tipoFilter === t}
              onClick={() => setTipoFilter(tipoFilter === t ? null : t)}
              count={items.filter((m) => m.tipo === t).length}
            >
              {t}
            </FilterChip>
          ))}
        </div>
      </TableToolbar>

      {view === "galeria" ? (
        isLoading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-60 w-full rounded-2xl" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <TableCard>
            <table className="w-full">
              <tbody>
                <EmptyRow
                  colSpan={1}
                  action={
                    <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
                      <UploadCloud /> Subir archivos
                    </Button>
                  }
                >
                  {items.length === 0 ? "Aún no hay archivos. Arrastra aquí imágenes, audio o modelos 3D." : "Ningún archivo coincide con la búsqueda."}
                </EmptyRow>
              </tbody>
            </table>
          </TableCard>
        ) : (
          <MultimediaGallery
            rows={rows}
            canReorder={!table.query && !tipoFilter && table.sort?.key === "orden" && table.sort.dir === "asc"}
            onReorder={reorder}
            onView={setViewing}
            onEdit={openEdit}
            onDelete={(m) => deleteMutation.mutate(m.multimediaID)}
          />
        )
      ) : (
      <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">Vista</TableHead>
            <SortHead label="Tipo" sortKey="tipo" sort={table.sort} onSort={table.toggleSort} />
            <SortHead label="Ruta" sortKey="url" sort={table.sort} onSort={table.toggleSort} />
            <TableHead>Peso</TableHead>
            <SortHead label="Orden" sortKey="orden" sort={table.sort} onSort={table.toggleSort} />
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <SkeletonRows cols={6} />}
          {rows.map((m) => (
            <TableRow key={m.multimediaID} className="cursor-pointer" onClick={() => openEdit(m)}>
              <TableCell>
                <MediaPreview
                  multimediaID={m.multimediaID}
                  tipo={m.tipo}
                  hasFile={m.binArchivoDanza}
                />
              </TableCell>
              <TableCell>
                <Badge variant="outline">{m.tipo}</Badge>
              </TableCell>
              <TableCell className="max-w-md truncate font-mono text-xs">
                {m.url}
                {m.binArchivoDanza && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setViewing(m)
                    }}
                    className="ml-2 text-primary underline"
                  >
                    ver
                  </button>
                )}
              </TableCell>
              <TableCell className="text-xs">
                <MediaSize
                  multimediaID={m.multimediaID}
                  tipo={m.tipo}
                  hasFile={m.binArchivoDanza}
                />
              </TableCell>
              <TableCell>{m.orden}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-end gap-1">
                  <EditButton title={`Editar "${m.url}"`} onClick={() => openEdit(m)} />
                  <ConfirmDeleteButton
                    description="Se eliminará este archivo de la danza."
                    onConfirm={() => deleteMutation.mutate(m.multimediaID)}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
          {!isLoading && rows.length === 0 && (
            <EmptyRow colSpan={6}>
              {items.length === 0 ? "Sin archivos todavía." : "Ningún archivo coincide con la búsqueda."}
            </EmptyRow>
          )}
        </TableBody>
      </Table>
      </TableCard>
      )}

      <Dialog open={viewing !== null} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate">{viewing?.url}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="flex flex-col gap-2">
              <MediaPreview
                viewer
                multimediaID={viewing.multimediaID}
                tipo={viewing.tipo}
                hasFile={viewing.binArchivoDanza}
              />
              <p className="text-xs text-muted-foreground">
                {viewing.tipo} · Peso:{" "}
                <MediaSize
                  multimediaID={viewing.multimediaID}
                  tipo={viewing.tipo}
                  hasFile={viewing.binArchivoDanza}
                />
                {viewing.descripcion ? ` · ${viewing.descripcion}` : ""}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setViewing(null)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function empty(danzaID: string, existing: Multimedia[]): Multimedia {
  return {
    multimediaID: nextMultimediaId(existing),
    danzaID,
    tipo: "ImagenCarrusel",
    url: "",
    binArchivoDanza: false,
    descripcion: "",
    orden: existing.filter((m) => m.danzaID === danzaID).length,
  }
}
