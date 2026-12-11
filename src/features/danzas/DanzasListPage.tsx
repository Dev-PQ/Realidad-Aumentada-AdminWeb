import * as React from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router-dom"
import { LayoutGrid, List, Plus, Sparkles } from "lucide-react"
import { toast } from "sonner"

import { deleteDanza } from "@/api/danzas"
import { extractErrorMessage } from "@/api/client"
import type { Danza, Multimedia } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ConfirmDeleteButton } from "@/components/confirm-delete-button"
import { EditButton } from "@/components/edit-button"
import { PageHeader } from "@/components/maintenance/PageHeader"
import { StatsRow } from "@/components/maintenance/StatsRow"
import { CompletitudBar } from "@/components/maintenance/CompletitudBar"
import { useSort } from "@/hooks/use-table-data"
import { EmptyRow, SkeletonRows, SortHead } from "@/components/maintenance/table-tools"
import { SearchInput } from "@/components/maintenance/SearchInput"
import { calcCompletitud, isPendienteSync } from "@/lib/danza-estado"
import { cn } from "@/lib/utils"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DanzaFormDialog } from "./DanzaFormDialog"
import { coverOf, useCatalogo, useCover } from "./use-danza-data"

type View = "tabla" | "tarjetas"
const VIEW_KEY = "danzas_view"

export function DanzasListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { danzas, multimedia, ubicaciones, categorias, isLoading } = useCatalogo()
  const categoria = (id: string) => categorias.find((c) => c.categoriaID === id)
  const [search, setSearch] = React.useState("")
  const [view, setViewState] = React.useState<View>(() =>
    localStorage.getItem(VIEW_KEY) === "tabla" ? "tabla" : "tarjetas"
  )
  const setView = (v: View) => {
    setViewState(v)
    localStorage.setItem(VIEW_KEY, v)
  }

  const deleteMutation = useMutation({
    mutationFn: deleteDanza,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["danzas"] })
      toast.success("Danza eliminada")
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  const q = search.trim().toLowerCase()
  const filtered = danzas?.filter(
    (d) =>
      !q ||
      [d.nombre, categoria(d.categoriaID)?.nombre, categoria(d.categoriaID)?.descripcion].some((v) =>
        v?.toLowerCase().includes(q)
      )
  )

  const info = (d: Danza) => {
    const media = multimedia.filter((m) => m.danzaID === d.danzaID)
    const ubic = ubicaciones.filter((u) => u.danzaID === d.danzaID)
    return { media, ubic, c: calcCompletitud(d, media, ubic) }
  }

  const { rows: sorted, sort, toggleSort } = useSort(filtered ?? [], {
    nombre: (d) => d.nombre,
    categoria: (d) => categoria(d.categoriaID)?.nombre ?? d.categoriaID,
    estado: (d) => d.estado,
    contenido: (d) => info(d).c.pct,
    sync: (d) => d.fechaUltimaSincronizacion ?? "",
  })

  const activas = danzas?.filter((d) => d.estado === "A").length ?? 0
  const sincronizadas = danzas?.filter((d) => d.sincronizadoOk).length ?? 0

  const actions = (d: Danza) => (
    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      <DanzaFormDialog danza={d} trigger={<EditButton title={`Editar "${d.nombre}"`} />} />
      <ConfirmDeleteButton
        description={`Se eliminará "${d.nombre}" junto con sus ubicaciones y archivos multimedia asociados.`}
        onConfirm={() => deleteMutation.mutate(d.danzaID)}
      />
    </div>
  )

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={Sparkles}
        title="Danzas"
        subtitle="Contenido cultural que se sincroniza hacia la app Flutter."
        action={
          <DanzaFormDialog
            danza={null}
            trigger={
              <Button>
                <Plus /> Nueva danza
              </Button>
            }
          />
        }
      />

      <StatsRow
        stats={[
          { label: "Total", value: isLoading ? "—" : (danzas?.length ?? 0) },
          { label: "Activas", value: isLoading ? "—" : activas },
          { label: "Sincronizadas", value: isLoading ? "—" : sincronizadas },
        ]}
      />

      <div className="flex flex-wrap items-stretch gap-3">
        <div className="min-w-0 flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar por nombre o categoría…"
            shown={filtered?.length ?? 0}
            total={danzas?.length ?? 0}
          />
        </div>
        <div className="flex items-center gap-1 rounded-xl border bg-card p-1.5 shadow-sm">
          {(
            [
              ["tarjetas", LayoutGrid, "Tarjetas"],
              ["tabla", List, "Tabla"],
            ] as const
          ).map(([v, Icon, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              title={label}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition",
                view === v
                  ? "bg-gradient-to-br from-[#1470b0] to-[#339fdf] text-white shadow-sm shadow-sky-500/30"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="size-4" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {view === "tarjetas" ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {isLoading &&
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border bg-card">
                <Skeleton className="h-40 w-full rounded-none" />
                <div className="flex flex-col gap-3 p-4">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-2 w-full" />
                </div>
              </div>
            ))}
          {sorted.map((d) => {
            const { media, c } = info(d)
            return (
              <DanzaCard
                key={d.danzaID}
                danza={d}
                categoriaNombre={categoria(d.categoriaID)?.nombre}
                media={media}
                pct={c.pct}
                items={c.items}
                onOpen={() => navigate(`/danzas/${d.danzaID}`)}
                actions={actions(d)}
              />
            )
          })}
          {!isLoading && sorted.length === 0 && (
            <div className="col-span-full rounded-2xl border bg-card">
              <table className="w-full">
                <tbody>
                  <EmptyRow colSpan={1}>{search ? `Sin resultados para "${search}"` : "No hay danzas registradas"}</EmptyRow>
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <SortHead label="Nombre" sortKey="nombre" sort={sort} onSort={toggleSort} />
                <SortHead label="Categoría" sortKey="categoria" sort={sort} onSort={toggleSort} />
                <SortHead label="Estado" sortKey="estado" sort={sort} onSort={toggleSort} />
                <SortHead label="Contenido" sortKey="contenido" sort={sort} onSort={toggleSort} />
                <SortHead label="Sincronizada" sortKey="sync" sort={sort} onSort={toggleSort} />
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <SkeletonRows cols={6} />}
              {sorted.map((d) => {
                const { c } = info(d)
                return (
                  <TableRow key={d.danzaID} className="cursor-pointer" onClick={() => navigate(`/danzas/${d.danzaID}`)}>
                    <TableCell className="font-medium">{d.nombre}</TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{categoria(d.categoriaID)?.nombre ?? "—"}</p>
                      {categoria(d.categoriaID)?.descripcion && (
                        <p className="max-w-sm truncate text-xs text-muted-foreground">
                          {categoria(d.categoriaID)?.descripcion}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={d.estado === "A" ? "success" : "secondary"}>
                        {d.estado === "A" ? "Activo" : "Borrador"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <CompletitudBar pct={c.pct} items={c.items} className="w-36" />
                    </TableCell>
                    <TableCell>
                      <SyncBadge danza={d} />
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end">{actions(d)}</div>
                    </TableCell>
                  </TableRow>
                )
              })}
              {!isLoading && filtered?.length === 0 && (
                <EmptyRow colSpan={6}>{search ? `Sin resultados para "${search}"` : "No hay danzas registradas"}</EmptyRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

function SyncBadge({ danza }: { danza: Danza }) {
  if (isPendienteSync(danza) && danza.fechaUltimaSincronizacion)
    return (
      <Badge variant="outline" className="border-amber-400/60 text-amber-600 dark:text-amber-300">
        Pendiente
      </Badge>
    )
  return danza.sincronizadoOk ? <Badge variant="success">Sí</Badge> : <Badge variant="outline">No</Badge>
}

function DanzaCard({
  danza,
  categoriaNombre,
  media,
  pct,
  items,
  onOpen,
  actions,
}: {
  danza: Danza
  categoriaNombre?: string
  media: Multimedia[]
  pct: number
  items: ReturnType<typeof calcCompletitud>["items"]
  onOpen: () => void
  actions: React.ReactNode
}) {
  const cover = useCover(coverOf(media)?.multimediaID, 640)
  const activo = danza.estado === "A"
  const pendiente = isPendienteSync(danza)
  return (
    <article
      onClick={onOpen}
      className="group relative cursor-pointer overflow-hidden rounded-2xl border bg-card shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-sky-500/10"
    >
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-[#0a1b30] via-[#0f2a4a] to-[#134a7c]">
        {cover ? (
          <img
            src={cover}
            alt=""
            loading="lazy"
            className="size-full object-cover transition duration-700 group-hover:scale-110"
          />
        ) : (
          <div className="grid size-full place-items-center text-6xl font-bold text-white/15">
            {danza.nombre.replace(/^Danza\s+/i, "").charAt(0)}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />
        <div className="absolute left-3 top-3 flex gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            <span className={cn("size-1.5 rounded-full", activo ? "bg-emerald-400 shadow-[0_0_8px_2px] shadow-emerald-400/60" : "bg-amber-400")} />
            {activo ? "Activo" : "Borrador"}
          </span>
          {pendiente && (
            <span className="rounded-full bg-amber-500/90 px-2.5 py-1 text-[11px] font-semibold text-white">Por sincronizar</span>
          )}
        </div>
        <div
          className="absolute right-2 top-2 rounded-lg bg-background/85 opacity-0 backdrop-blur transition group-hover:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          {actions}
        </div>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-widest text-primary">{categoriaNombre ?? "Sin categoría"}</p>
          <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug">{danza.nombre}</h3>
        </div>
        <CompletitudBar pct={pct} items={items} />
      </div>
    </article>
  )
}
