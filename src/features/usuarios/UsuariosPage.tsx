import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Users } from "lucide-react"
import { toast } from "sonner"
import md5 from "blueimp-md5"

import { deleteUsuario, listPerfiles, listUsuarios, saveUsuario } from "@/api/seguridad"
import { extractErrorMessage } from "@/api/client"
import { estadoBadgeVariant, estadoLabel } from "@/lib/estado"
import type { Usuario } from "@/api/types"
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
import { InitialsAvatar } from "@/components/maintenance/InitialsAvatar"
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

function empty(): Usuario {
  return {
    codUsuario: "",
    nombre_Usuario: "",
    flagActDir: false,
    passwd: "",
    estado: "A",
    idPerfil: 0,
    userNew: null,
    dateNew: "",
    userEdit: null,
    dateEdit: null,
    mail: "",
  }
}

export function UsuariosPage() {
  const queryClient = useQueryClient()
  const { data: usuarios, isLoading } = useQuery({ queryKey: ["usuarios"], queryFn: listUsuarios })
  const { data: perfiles } = useQuery({ queryKey: ["perfiles"], queryFn: listPerfiles })

  const [open, setOpen] = React.useState(false)
  const [form, setForm] = React.useState<Usuario>(empty())
  const [search, setSearch] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")

  const saveMutation = useMutation({
    mutationFn: saveUsuario,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["usuarios"] })
      toast.success("Usuario guardado")
      setOpen(false)
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteUsuario,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["usuarios"] })
      toast.success("Usuario eliminado")
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  function openCreate() {
    setForm(empty())
    setNewPassword("")
    setOpen(true)
  }

  function openEdit(u: Usuario) {
    setForm(u)
    setNewPassword("")
    setOpen(true)
  }

  function set<K extends keyof Usuario>(key: K, value: Usuario[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const isNew = !usuarios?.some((u) => u.codUsuario === form.codUsuario)
  const perfilNombre = (id: number) => perfiles?.find((p) => p.idPerfil === id)?.des_Perfil ?? id

  const q = search.trim().toLowerCase()
  const filtered = usuarios?.filter(
    (u) =>
      !q ||
      [u.codUsuario, u.nombre_Usuario, u.mail].some((v) => v?.toLowerCase().includes(q))
  )
  const { rows: sorted, sort, toggleSort } = useSort(filtered ?? [], {
    usuario: (u) => u.codUsuario,
    nombre: (u) => u.nombre_Usuario,
    perfil: (u) => String(perfilNombre(u.idPerfil)),
    estado: (u) => u.estado,
  })
  const totalActivos = usuarios?.filter((u) => u.estado === "A").length ?? 0
  const totalInactivos = (usuarios?.length ?? 0) - totalActivos

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={Users}
        title="Usuarios"
        subtitle={
          isLoading
            ? "Cargando…"
            : `${usuarios?.length ?? 0} usuario${usuarios?.length !== 1 ? "s" : ""} registrado${usuarios?.length !== 1 ? "s" : ""}`
        }
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>
                <Plus /> Nuevo usuario
              </Button>
            </DialogTrigger>
            <DialogContent>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                // Contraseña nueva -> MD5 (mayúsculas, como las ya guardadas y como
                // la compara el login). Vacía en edición -> se reenvía el hash actual
                // sin tocarlo.
                const passwd = newPassword ? md5(newPassword).toUpperCase() : form.passwd
                saveMutation.mutate({ ...form, passwd })
              }}
            >
              <DialogHeader>
                <DialogTitle>{isNew ? "Nuevo usuario" : "Editar usuario"}</DialogTitle>
                <DialogDescription>
                  La contraseña se guarda cifrada (MD5).
                  {!isNew && " Déjala vacía para conservar la actual."}
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="codUsuario">Usuario</Label>
                  <Input
                    id="codUsuario"
                    value={form.codUsuario}
                    disabled={!isNew}
                    onChange={(e) => set("codUsuario", e.target.value)}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="nombre_Usuario">Nombre completo</Label>
                  <Input
                    id="nombre_Usuario"
                    value={form.nombre_Usuario}
                    onChange={(e) => set("nombre_Usuario", e.target.value)}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="passwd">{isNew ? "Contraseña" : "Nueva contraseña"}</Label>
                  <Input
                    id="passwd"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    placeholder={isNew ? undefined : "Dejar vacío para conservar la actual"}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required={isNew}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="mail">Correo</Label>
                  <Input
                    id="mail"
                    type="email"
                    value={form.mail ?? ""}
                    onChange={(e) => set("mail", e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="idPerfil">Perfil</Label>
                    <Select
                      value={form.idPerfil ? String(form.idPerfil) : ""}
                      onValueChange={(v) => set("idPerfil", Number(v))}
                    >
                      <SelectTrigger id="idPerfil">
                        <SelectValue placeholder="Selecciona…" />
                      </SelectTrigger>
                      <SelectContent>
                        {perfiles?.map((p) => (
                          <SelectItem key={p.idPerfil} value={String(p.idPerfil)}>
                            {p.des_Perfil}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="estado">Estado</Label>
                    <Select
                      value={form.estado}
                      onValueChange={(v) => set("estado", v as Usuario["estado"])}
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
          { label: "Total", value: isLoading ? "—" : (usuarios?.length ?? 0) },
          { label: "Activos", value: isLoading ? "—" : totalActivos, className: "text-emerald-600" },
          { label: "Inactivos", value: isLoading ? "—" : totalInactivos },
        ]}
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Buscar por usuario, nombre o correo…"
        shown={filtered?.length ?? 0}
        total={usuarios?.length ?? 0}
      />

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <SortHead label="Usuario" sortKey="usuario" sort={sort} onSort={toggleSort} />
              <SortHead label="Nombre" sortKey="nombre" sort={sort} onSort={toggleSort} />
              <SortHead label="Perfil" sortKey="perfil" sort={sort} onSort={toggleSort} />
              <SortHead label="Estado" sortKey="estado" sort={sort} onSort={toggleSort} />
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && <SkeletonRows cols={5} />}
            {sorted.map((u) => (
              <TableRow key={u.codUsuario} className="cursor-pointer" onClick={() => openEdit(u)}>
                <TableCell className="font-medium">{u.codUsuario}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <InitialsAvatar label={u.nombre_Usuario} />
                    <div>
                      <p className="leading-tight">{u.nombre_Usuario}</p>
                      {u.mail && (
                        <p className="text-xs leading-tight text-muted-foreground">{u.mail}</p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">{perfilNombre(u.idPerfil)}</TableCell>
                <TableCell>
                  <Badge variant={estadoBadgeVariant(u.estado)}>{estadoLabel(u.estado)}</Badge>
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <EditButton title={`Editar "${u.codUsuario}"`} onClick={() => openEdit(u)} />
                    <ConfirmDeleteButton
                      description={`Se eliminará el usuario "${u.codUsuario}".`}
                      onConfirm={() => deleteMutation.mutate(u.codUsuario)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && filtered?.length === 0 && (
              <EmptyRow colSpan={5}>{search ? `Sin resultados para "${search}"` : "No hay usuarios registrados"}</EmptyRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
