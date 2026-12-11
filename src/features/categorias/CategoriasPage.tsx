import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Tags } from "lucide-react"
import { toast } from "sonner"

import { listCategorias, saveCategoria, deleteCategoria } from "@/api/danzas"
import { extractErrorMessage } from "@/api/client"
import type { Categoria } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ConfirmDeleteButton } from "@/components/confirm-delete-button"
import { EditButton } from "@/components/edit-button"
import { PageHeader } from "@/components/maintenance/PageHeader"
import { StatsRow } from "@/components/maintenance/StatsRow"
import { useSort } from "@/hooks/use-table-data"
import { SortHead, SkeletonRows, EmptyRow } from "@/components/maintenance/table-tools"
import { SearchInput } from "@/components/maintenance/SearchInput"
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

const EMPTY: Categoria = { categoriaID: "", nombre: "", descripcion: "" }

export function CategoriasPage() {
  const queryClient = useQueryClient()
  const { data: categorias, isLoading } = useQuery({
    queryKey: ["categorias"],
    queryFn: listCategorias,
  })

  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Categoria | null>(null)
  const [search, setSearch] = React.useState("")

  const saveMutation = useMutation({
    mutationFn: saveCategoria,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categorias"] })
      toast.success("Categoría guardada")
      setOpen(false)
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteCategoria,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categorias"] })
      toast.success("Categoría eliminada")
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  function openCreate() {
    setEditing({ ...EMPTY })
    setOpen(true)
  }

  function openEdit(categoria: Categoria) {
    setEditing({ ...categoria })
    setOpen(true)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    saveMutation.mutate(editing)
  }

  const isNew = editing && !categorias?.some((c) => c.categoriaID === editing.categoriaID)

  const q = search.trim().toLowerCase()
  const filtered = categorias?.filter(
    (c) =>
      !q ||
      [c.categoriaID, c.nombre, c.descripcion].some((v) => v?.toLowerCase().includes(q))
  )
  const { rows: sorted, sort, toggleSort } = useSort(filtered ?? [], {
    id: (c) => c.categoriaID,
    nombre: (c) => c.nombre,
    descripcion: (c) => c.descripcion ?? "",
  })

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={Tags}
        title="Categorías"
        subtitle={
          isLoading
            ? "Cargando…"
            : `${categorias?.length ?? 0} categoría${categorias?.length !== 1 ? "s" : ""} registrada${categorias?.length !== 1 ? "s" : ""}`
        }
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>
                <Plus /> Nueva categoría
              </Button>
            </DialogTrigger>
            <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>{isNew ? "Nueva categoría" : "Editar categoría"}</DialogTitle>
                <DialogDescription>
                  El ID es el identificador usado internamente (p. ej. "festiva").
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="categoriaID">ID</Label>
                  <Input
                    id="categoriaID"
                    value={editing?.categoriaID ?? ""}
                    disabled={!isNew}
                    onChange={(e) =>
                      setEditing((prev) => prev && { ...prev, categoriaID: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="nombre">Nombre</Label>
                  <Input
                    id="nombre"
                    value={editing?.nombre ?? ""}
                    onChange={(e) =>
                      setEditing((prev) => prev && { ...prev, nombre: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="descripcion">Descripción</Label>
                  <Textarea
                    id="descripcion"
                    value={editing?.descripcion ?? ""}
                    onChange={(e) =>
                      setEditing((prev) => prev && { ...prev, descripcion: e.target.value })
                    }
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={saveMutation.isPending}>
                  Guardar
                </Button>
              </DialogFooter>
            </form>
              </DialogContent>
            </Dialog>
          }
        />

      <StatsRow stats={[{ label: "Total", value: isLoading ? "—" : (categorias?.length ?? 0) }]} />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Buscar por ID, nombre o descripción…"
        shown={filtered?.length ?? 0}
        total={categorias?.length ?? 0}
      />

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <SortHead label="ID" sortKey="id" sort={sort} onSort={toggleSort} />
              <SortHead label="Nombre" sortKey="nombre" sort={sort} onSort={toggleSort} />
              <SortHead label="Descripción" sortKey="descripcion" sort={sort} onSort={toggleSort} />
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && <SkeletonRows cols={4} />}
            {sorted.map((c) => (
              <TableRow key={c.categoriaID} className="cursor-pointer" onClick={() => openEdit(c)}>
                <TableCell className="font-medium">{c.categoriaID}</TableCell>
                <TableCell>{c.nombre}</TableCell>
                <TableCell className="max-w-md truncate text-muted-foreground">
                  {c.descripcion}
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <EditButton title={`Editar "${c.nombre}"`} onClick={() => openEdit(c)} />
                    <ConfirmDeleteButton
                      description={`Se eliminará la categoría "${c.nombre}". Danzas que la usen quedarán con una referencia inválida.`}
                      onConfirm={() => deleteMutation.mutate(c.categoriaID)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && filtered?.length === 0 && (
              <EmptyRow colSpan={4}>{search ? `Sin resultados para "${search}"` : "No hay categorías registradas"}</EmptyRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
