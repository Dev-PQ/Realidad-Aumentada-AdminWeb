import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

import { deletePerfil, lastPerfilId, listPerfiles, savePerfil } from "@/api/seguridad"
import { extractErrorMessage } from "@/api/client"
import { estadoBadgeVariant, estadoLabel } from "@/lib/estado"
import type { Perfil } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { ConfirmDeleteButton } from "@/components/confirm-delete-button"
import { EditButton } from "@/components/edit-button"
import { PageHeader } from "@/components/maintenance/PageHeader"
import { StatsRow } from "@/components/maintenance/StatsRow"
import { useSort } from "@/hooks/use-table-data"
import { SortHead, SkeletonRows, EmptyRow } from "@/components/maintenance/table-tools"
import { SearchInput } from "@/components/maintenance/SearchInput"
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
import { PermisosDialog } from "./PermisosDialog"

function empty(): Perfil {
  return { idPerfil: 0, des_Perfil: "", estado: "A" }
}

export function PerfilesPage() {
  const queryClient = useQueryClient()
  const { data: perfiles, isLoading } = useQuery({ queryKey: ["perfiles"], queryFn: listPerfiles })

  const [open, setOpen] = React.useState(false)
  const [form, setForm] = React.useState<Perfil>(empty())
  const [isNew, setIsNew] = React.useState(true)
  const [permisosPerfil, setPermisosPerfil] = React.useState<Perfil | null>(null)
  const [search, setSearch] = React.useState("")

  const saveMutation = useMutation({
    mutationFn: savePerfil,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["perfiles"] })
      toast.success("Perfil guardado")
      setOpen(false)
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: deletePerfil,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["perfiles"] })
      toast.success("Perfil eliminado")
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  async function openCreate() {
    // PerfilFacade.Grabar rechaza IDPerfil <= 0 ("no puede ser vacío"), asi
    // que hay que proponer un ID valido de antemano -- el SP igual ignora
    // este valor y deja que la IDENTITY real asigne el ID final si no existe.
    const next = (await lastPerfilId()) + 1
    setForm({ ...empty(), idPerfil: next })
    setIsNew(true)
    setOpen(true)
  }

  function openEdit(p: Perfil) {
    setForm(p)
    setIsNew(false)
    setOpen(true)
  }

  const q = search.trim().toLowerCase()
  const filtered = perfiles?.filter((p) => !q || p.des_Perfil?.toLowerCase().includes(q))
  const { rows: sorted, sort, toggleSort } = useSort(filtered ?? [], {
    nombre: (p) => p.des_Perfil ?? "",
    estado: (p) => p.estado,
  })
  const totalActivos = perfiles?.filter((p) => p.estado === "A").length ?? 0
  const totalInactivos = (perfiles?.length ?? 0) - totalActivos

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={ShieldCheck}
        title="Perfiles"
        subtitle={
          isLoading
            ? "Cargando…"
            : `${perfiles?.length ?? 0} perfil${perfiles?.length !== 1 ? "es" : ""} registrado${perfiles?.length !== 1 ? "s" : ""}`
        }
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>
                <Plus /> Nuevo perfil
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
                <DialogTitle>{isNew ? "Nuevo perfil" : "Editar perfil"}</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="des_Perfil">Nombre</Label>
                  <Input
                    id="des_Perfil"
                    value={form.des_Perfil}
                    onChange={(e) => setForm((p) => ({ ...p, des_Perfil: e.target.value }))}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="estado">Estado</Label>
                  <Select
                    value={form.estado}
                    onValueChange={(v) => setForm((p) => ({ ...p, estado: v as Perfil["estado"] }))}
                  >
                    <SelectTrigger id="estado">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">Activo</SelectItem>
                      <SelectItem value="I">Inactivo</SelectItem>
                    </SelectContent>
                  </Select>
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

      <StatsRow
        stats={[
          { label: "Total", value: isLoading ? "—" : (perfiles?.length ?? 0) },
          { label: "Activos", value: isLoading ? "—" : totalActivos, className: "text-emerald-600" },
          { label: "Inactivos", value: isLoading ? "—" : totalInactivos },
        ]}
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Buscar por nombre…"
        shown={filtered?.length ?? 0}
        total={perfiles?.length ?? 0}
      />

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <SortHead label="Nombre" sortKey="nombre" sort={sort} onSort={toggleSort} />
              <SortHead label="Estado" sortKey="estado" sort={sort} onSort={toggleSort} />
              <TableHead className="w-32" />
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && <SkeletonRows cols={4} />}
            {sorted.map((p) => (
              <TableRow key={p.idPerfil} className="cursor-pointer" onClick={() => openEdit(p)}>
                <TableCell className="font-medium">{p.des_Perfil}</TableCell>
                <TableCell>
                  <Badge variant={estadoBadgeVariant(p.estado)}>{estadoLabel(p.estado)}</Badge>
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Button variant="outline" size="sm" onClick={() => setPermisosPerfil(p)}>
                    <ShieldCheck /> Permisos
                  </Button>
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <EditButton title={`Editar "${p.des_Perfil}"`} onClick={() => openEdit(p)} />
                    <ConfirmDeleteButton
                      description={`Se eliminará el perfil "${p.des_Perfil}". Falla si hay usuarios asignados a él.`}
                      onConfirm={() => deleteMutation.mutate(p.idPerfil)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && filtered?.length === 0 && (
              <EmptyRow colSpan={4}>{search ? `Sin resultados para "${search}"` : "No hay perfiles registrados"}</EmptyRow>
            )}
          </TableBody>
        </Table>
      </div>

      <PermisosDialog
        perfil={permisosPerfil}
        open={!!permisosPerfil}
        onOpenChange={(o) => !o && setPermisosPerfil(null)}
      />
    </div>
  )
}
