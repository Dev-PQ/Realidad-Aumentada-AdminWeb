import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import { toast } from "sonner"

import {
  deleteConfiguracion,
  lastConfiguracionId,
  listConfiguraciones,
  saveConfiguracion,
} from "@/api/configuracion"
import { extractErrorMessage } from "@/api/client"
import type { ConfiguracionSistema } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ConfirmDeleteButton } from "@/components/confirm-delete-button"
import { EditButton } from "@/components/edit-button"
import { useTableData } from "@/hooks/use-table-data"
import { EmptyRow, SortHead, TableCard, TableToolbar, SkeletonRows } from "@/components/maintenance/table-tools"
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

function empty(): ConfiguracionSistema {
  return { id: 0, clave: "", valor: "", descripcion: "", fechaCreacion: "", fechaModificacion: "" }
}

export function ConfiguracionPage() {
  const queryClient = useQueryClient()
  const { data: configs, isLoading } = useQuery({
    queryKey: ["configuraciones"],
    queryFn: listConfiguraciones,
  })

  const table = useTableData(configs ?? [], {
    searchText: (c) => `${c.clave} ${c.valor} ${c.descripcion ?? ""}`,
    accessors: { clave: (c) => c.clave, valor: (c) => c.valor, descripcion: (c) => c.descripcion ?? "" },
    initialSort: { key: "clave", dir: "asc" },
  })

  const [open, setOpen] = React.useState(false)
  const [form, setForm] = React.useState<ConfiguracionSistema>(empty())
  const [isNew, setIsNew] = React.useState(true)

  const saveMutation = useMutation({
    mutationFn: saveConfiguracion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["configuraciones"] })
      toast.success("Configuración guardada")
      setOpen(false)
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteConfiguracion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["configuraciones"] })
      toast.success("Configuración eliminada")
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  async function openCreate() {
    // ConfiguracionesSistemaFacade.Grabar rechaza Id <= 0 ("no puede ser
    // vacío"); se propone el siguiente ID de antemano, igual que en Perfil.
    const next = (await lastConfiguracionId()) + 1
    setForm({ ...empty(), id: next })
    setIsNew(true)
    setOpen(true)
  }

  function openEdit(c: ConfiguracionSistema) {
    setForm(c)
    setIsNew(false)
    setOpen(true)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Configuración del sistema</h1>
          <p className="text-sm text-muted-foreground">Catálogo clave/valor de parámetros.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus /> Nuevo parámetro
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
                <DialogTitle>{isNew ? "Nuevo parámetro" : "Editar parámetro"}</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="clave">Clave</Label>
                  <Input
                    id="clave"
                    value={form.clave}
                    onChange={(e) => setForm((p) => ({ ...p, clave: e.target.value }))}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="valor">Valor</Label>
                  <Textarea
                    id="valor"
                    value={form.valor}
                    onChange={(e) => setForm((p) => ({ ...p, valor: e.target.value }))}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="descripcion">Descripción</Label>
                  <Input
                    id="descripcion"
                    value={form.descripcion ?? ""}
                    onChange={(e) => setForm((p) => ({ ...p, descripcion: e.target.value }))}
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
      </div>

      <TableToolbar
        query={table.query}
        onQuery={table.setQuery}
        placeholder="Buscar clave, valor o descripción…"
        shown={table.rows.length}
        total={table.total}
      />

      <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <SortHead label="Clave" sortKey="clave" sort={table.sort} onSort={table.toggleSort} />
            <SortHead label="Valor" sortKey="valor" sort={table.sort} onSort={table.toggleSort} />
            <SortHead label="Descripción" sortKey="descripcion" sort={table.sort} onSort={table.toggleSort} />
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <SkeletonRows cols={4} />}
          {table.rows.map((c) => (
            <TableRow key={c.id} className="cursor-pointer" onClick={() => openEdit(c)}>
              <TableCell className="font-medium">{c.clave}</TableCell>
              <TableCell className="max-w-xs truncate">{c.valor}</TableCell>
              <TableCell className="text-muted-foreground">{c.descripcion}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-end gap-1">
                  <EditButton title={`Editar "${c.clave}"`} onClick={() => openEdit(c)} />
                  <ConfirmDeleteButton
                    description={`Se eliminará el parámetro "${c.clave}".`}
                    onConfirm={() => deleteMutation.mutate(c.id)}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
          {!isLoading && table.rows.length === 0 && (
            <EmptyRow colSpan={4}>
              {table.total === 0 ? "Sin parámetros todavía." : "Ningún parámetro coincide con la búsqueda."}
            </EmptyRow>
          )}
        </TableBody>
      </Table>
      </TableCard>
    </div>
  )
}
