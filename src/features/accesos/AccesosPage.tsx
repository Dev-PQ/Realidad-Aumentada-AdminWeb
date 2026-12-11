import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ChevronDown, ChevronRight, KeyRound, Plus } from "lucide-react"
import { toast } from "sonner"

import { deleteAcceso, listAccesos, saveAcceso } from "@/api/seguridad"
import { extractErrorMessage } from "@/api/client"
import { estadoBadgeVariant, estadoLabel } from "@/lib/estado"
import type { Acceso } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { ConfirmDeleteButton } from "@/components/confirm-delete-button"
import { EditButton } from "@/components/edit-button"
import { PageHeader } from "@/components/maintenance/PageHeader"
import { StatsRow } from "@/components/maintenance/StatsRow"
import { SearchInput } from "@/components/maintenance/SearchInput"
import { SkeletonRows, EmptyRow } from "@/components/maintenance/table-tools"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { IconPicker } from "@/components/icon-picker"
import { getIconComponent } from "@/lib/icons"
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

function empty(): Acceso {
  return {
    cod_Acceso: "",
    nombre_Acceso: "",
    descripcion: "",
    comando: "",
    nivel: 1,
    estado: "A",
    cod_Sistema: "RA-GEO",
    icono: null,
  }
}

// Los codigos de Acceso se agrupan por millar: [10000, 20000) es un grupo
// cuyo padre (nivel 0) es 10000, y sus hijos (nivel 1) son los multiplos de
// 100 dentro del rango (10100, 10200, ...). Sirve tanto para la vista
// agrupada de la tabla como para sugerir el siguiente codigo al crear.
const GROUP_STEP = 10000
const CHILD_STEP = 100

function groupKeyOf(codAcceso: string): number | null {
  const n = Number(codAcceso)
  if (!Number.isFinite(n) || n <= 0) return null
  return Math.floor(n / GROUP_STEP) * GROUP_STEP
}

function nextLevel0Code(accesos: Acceso[] | undefined): number {
  const level0 = (accesos ?? [])
    .map((a) => Number(a.cod_Acceso))
    .filter((n) => Number.isFinite(n) && n > 0 && n % GROUP_STEP === 0)
  return level0.length ? Math.max(...level0) + GROUP_STEP : GROUP_STEP
}

function nextChildCode(accesos: Acceso[] | undefined, groupKey: number): number {
  const children = (accesos ?? [])
    .map((a) => Number(a.cod_Acceso))
    .filter((n) => Number.isFinite(n) && n !== groupKey && groupKeyOf(String(n)) === groupKey)
  return children.length ? Math.max(...children) + CHILD_STEP : groupKey + CHILD_STEP
}

const NEW_GROUP = "__new__"

interface AccesoRow {
  acceso: Acceso
  isChild: boolean
  groupKey: number | null
  childCount: number
}

// Agrupa para la tabla: padre de cada grupo primero, luego sus hijos
// ordenados; los codigos que no siguen el patron numerico (o codigos
// huerfanos sin padre) van al final tal cual.
function groupAccesos(accesos: Acceso[] | undefined): AccesoRow[] {
  if (!accesos) return []
  const groups = new Map<number, { parent?: Acceso; children: Acceso[] }>()
  const rest: Acceso[] = []
  for (const a of accesos) {
    const key = groupKeyOf(a.cod_Acceso)
    if (key === null) {
      rest.push(a)
      continue
    }
    const g = groups.get(key) ?? { children: [] }
    if (Number(a.cod_Acceso) === key) g.parent = a
    else g.children.push(a)
    groups.set(key, g)
  }
  const rows: AccesoRow[] = []
  for (const key of [...groups.keys()].sort((x, y) => x - y)) {
    const g = groups.get(key)!
    g.children.sort((x, y) => Number(x.cod_Acceso) - Number(y.cod_Acceso))
    if (g.parent) rows.push({ acceso: g.parent, isChild: false, groupKey: key, childCount: g.children.length })
    for (const child of g.children) {
      rows.push({ acceso: child, isChild: !!g.parent, groupKey: key, childCount: 0 })
    }
  }
  for (const a of rest.sort((x, y) => x.cod_Acceso.localeCompare(y.cod_Acceso))) {
    rows.push({ acceso: a, isChild: false, groupKey: null, childCount: 0 })
  }
  return rows
}

export function AccesosPage() {
  const queryClient = useQueryClient()
  const { data: accesos, isLoading } = useQuery({ queryKey: ["accesos"], queryFn: listAccesos })

  const [open, setOpen] = React.useState(false)
  const [mode, setMode] = React.useState<"create" | "edit">("create")
  const [form, setForm] = React.useState<Acceso>(empty())
  const [groupChoice, setGroupChoice] = React.useState<string>(NEW_GROUP)
  const [search, setSearch] = React.useState("")
  const [collapsed, setCollapsed] = React.useState<Set<number>>(new Set())

  const saveMutation = useMutation({
    mutationFn: saveAcceso,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accesos"] })
      toast.success("Acceso guardado")
      setOpen(false)
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteAcceso,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accesos"] })
      toast.success("Acceso eliminado")
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  const level0Groups = React.useMemo(
    () =>
      (accesos ?? [])
        .filter((a) => groupKeyOf(a.cod_Acceso) === Number(a.cod_Acceso))
        .sort((a, b) => Number(a.cod_Acceso) - Number(b.cod_Acceso)),
    [accesos]
  )

  const groupedRows = React.useMemo(() => groupAccesos(accesos), [accesos])

  function openCreate() {
    setMode("create")
    setForm({ ...empty(), cod_Acceso: String(nextLevel0Code(accesos)), nivel: 0 })
    setGroupChoice(NEW_GROUP)
    setOpen(true)
  }

  function openEdit(a: Acceso) {
    setMode("edit")
    setForm(a)
    setOpen(true)
  }

  function toggleGroup(key: number) {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function handleGroupChange(value: string) {
    setGroupChoice(value)
    if (value === NEW_GROUP) {
      setForm((p) => ({ ...p, cod_Acceso: String(nextLevel0Code(accesos)), nivel: 0 }))
    } else {
      const groupKey = Number(value)
      setForm((p) => ({ ...p, cod_Acceso: String(nextChildCode(accesos, groupKey)), nivel: 1 }))
    }
  }

  const q = search.trim().toLowerCase()
  const filtered = accesos?.filter(
    (a) =>
      !q ||
      [a.cod_Acceso, a.nombre_Acceso, a.comando, a.descripcion].some((v) =>
        v?.toLowerCase().includes(q)
      )
  )
  const totalActivos = accesos?.filter((a) => a.estado === "A").length ?? 0
  const totalInactivos = (accesos?.length ?? 0) - totalActivos

  const visibleRows = q
    ? (filtered ?? []).map((a) => ({ acceso: a, isChild: false, groupKey: null, childCount: 0 }) as AccesoRow)
    : groupedRows.filter((r) => !(r.isChild && r.groupKey !== null && collapsed.has(r.groupKey)))

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={KeyRound}
        title="Accesos de Menú"
        subtitle={
          isLoading
            ? "Cargando…"
            : `${accesos?.length ?? 0} acceso${accesos?.length !== 1 ? "s" : ""} registrado${accesos?.length !== 1 ? "s" : ""}`
        }
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>
                <Plus /> Nuevo acceso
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
                <DialogTitle>{mode === "create" ? "Nuevo acceso" : "Editar acceso"}</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-4">
                {mode === "create" && (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="grupo">Grupo</Label>
                    <Select value={groupChoice} onValueChange={handleGroupChange}>
                      <SelectTrigger id="grupo">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NEW_GROUP}>+ Nuevo nivel 0</SelectItem>
                        {level0Groups.map((g) => (
                          <SelectItem key={g.cod_Acceso} value={g.cod_Acceso}>
                            {g.cod_Acceso} — {g.nombre_Acceso}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cod_Acceso">Código</Label>
                  <Input
                    id="cod_Acceso"
                    value={form.cod_Acceso}
                    disabled={mode === "edit"}
                    onChange={(e) => setForm((p) => ({ ...p, cod_Acceso: e.target.value }))}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="nombre_Acceso">Nombre</Label>
                  <Input
                    id="nombre_Acceso"
                    value={form.nombre_Acceso}
                    onChange={(e) => setForm((p) => ({ ...p, nombre_Acceso: e.target.value }))}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="comando">Ruta / comando</Label>
                  <Input
                    id="comando"
                    value={form.comando ?? ""}
                    onChange={(e) => setForm((p) => ({ ...p, comando: e.target.value }))}
                    placeholder="/danzas"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Icono</Label>
                  <IconPicker
                    value={form.icono}
                    onChange={(icono) => setForm((p) => ({ ...p, icono }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="nivel">Nivel</Label>
                    <Input
                      id="nivel"
                      type="number"
                      value={form.nivel}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, nivel: Number(e.target.value) }))
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="estado">Estado</Label>
                    <Select
                      value={form.estado}
                      onValueChange={(v) =>
                        setForm((p) => ({ ...p, estado: v as Acceso["estado"] }))
                      }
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
          { label: "Total", value: isLoading ? "—" : (accesos?.length ?? 0) },
          { label: "Grupos", value: isLoading ? "—" : level0Groups.length, className: "text-primary" },
          { label: "Activos", value: isLoading ? "—" : totalActivos, className: "text-emerald-600" },
          { label: "Inactivos", value: isLoading ? "—" : totalInactivos },
        ]}
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Buscar por código, nombre o descripción…"
        shown={filtered?.length ?? 0}
        total={accesos?.length ?? 0}
      />

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Sistema</TableHead>
            <TableHead>Cód. Acceso</TableHead>
            <TableHead>Nombre</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead>Comando</TableHead>
            <TableHead>Niv.</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="w-20">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <SkeletonRows cols={8} />}
          {!isLoading &&
            visibleRows.map(({ acceso: a, isChild, groupKey, childCount }) => {
              const Icon = getIconComponent(a.icono)
              const isGroup = !isChild && childCount > 0
              return (
              <TableRow key={a.cod_Acceso}>
                <TableCell>
                  {a.cod_Sistema && <Badge variant="outline">{a.cod_Sistema}</Badge>}
                </TableCell>
                <TableCell className="font-mono text-xs">
                  <span className={isChild ? "pl-5 inline-flex items-center gap-1" : "inline-flex items-center gap-1 font-semibold"}>
                    {isGroup ? (
                      <button
                        type="button"
                        onClick={() => toggleGroup(groupKey as number)}
                        className="rounded p-0.5 text-muted-foreground hover:bg-accent"
                      >
                        {collapsed.has(groupKey as number) ? (
                          <ChevronRight size={14} />
                        ) : (
                          <ChevronDown size={14} />
                        )}
                      </button>
                    ) : (
                      isChild && <span className="inline-block w-[18px]" />
                    )}
                    {a.cod_Acceso}
                    {isGroup && <span className="text-muted-foreground">({childCount})</span>}
                  </span>
                </TableCell>
                <TableCell className={isChild ? "text-muted-foreground" : "font-medium"}>
                  <span className="flex items-center gap-2">
                    {Icon && <Icon size={14} className="shrink-0 text-muted-foreground" />}
                    {a.nombre_Acceso}
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground">{a.descripcion}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {a.comando}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{a.nivel}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={estadoBadgeVariant(a.estado)}>{estadoLabel(a.estado)}</Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <EditButton title={`Editar "${a.nombre_Acceso}"`} onClick={() => openEdit(a)} />
                    <ConfirmDeleteButton
                      description={`Se eliminará el acceso "${a.nombre_Acceso}" y sus asignaciones a perfiles.`}
                      onConfirm={() => deleteMutation.mutate(a.cod_Acceso)}
                    />
                  </div>
                </TableCell>
              </TableRow>
              )
            })}
          {!isLoading && visibleRows.length === 0 && (
              <EmptyRow colSpan={8}>{search ? `Sin resultados para "${search}"` : "No hay accesos registrados"}</EmptyRow>
            )}
        </TableBody>
        </Table>
      </div>
    </div>
  )
}
