import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import { toast } from "sonner"

import { deleteUbicacion, listUbicaciones, saveUbicacion } from "@/api/danzas"
import { extractErrorMessage } from "@/api/client"
import type { Ubicacion } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ConfirmDeleteButton } from "@/components/confirm-delete-button"
import { EditButton } from "@/components/edit-button"
import { MapPicker } from "./MapPicker"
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

export function UbicacionesTab({ danzaID }: { danzaID: string }) {
  const queryClient = useQueryClient()
  const { data: all, isLoading } = useQuery({
    queryKey: ["ubicaciones"],
    queryFn: listUbicaciones,
  })
  const ubicaciones = all?.filter((u) => u.danzaID === danzaID) ?? []

  const table = useTableData(ubicaciones, {
    searchText: (u) => `${u.ubicacionID} ${u.direccion ?? ""} ${u.latitud} ${u.longitud}`,
    accessors: {
      id: (u) => u.ubicacionID,
      lat: (u) => u.latitud,
      lng: (u) => u.longitud,
      ref: (u) => u.direccion ?? "",
    },
  })

  const [open, setOpen] = React.useState(false)
  const [form, setForm] = React.useState<Ubicacion>(() => empty(danzaID))
  // ultima referencia sugerida por el mapa: solo se sobrescribe si el usuario no la edito a mano
  const autoLabel = React.useRef<string>("")

  const saveMutation = useMutation({
    mutationFn: saveUbicacion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ubicaciones"] })
      queryClient.invalidateQueries({ queryKey: ["danza", danzaID] })
      queryClient.invalidateQueries({ queryKey: ["danzas"] })
      toast.success("Ubicación guardada — recuerda Sincronizar para que se vea en la app")
      setOpen(false)
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteUbicacion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ubicaciones"] })
      queryClient.invalidateQueries({ queryKey: ["danza", danzaID] })
      queryClient.invalidateQueries({ queryKey: ["danzas"] })
      toast.success("Ubicación eliminada")
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  function openCreate() {
    setForm(empty(danzaID))
    autoLabel.current = ""
    setOpen(true)
  }

  function openEdit(u: Ubicacion) {
    setForm(u)
    autoLabel.current = ""
    setOpen(true)
  }

  function handlePick(lat: number, lng: number, label?: string) {
    setForm((prev) => {
      const canFill = !!label && (!prev.direccion || prev.direccion === autoLabel.current)
      if (canFill) autoLabel.current = label!
      return {
        ...prev,
        latitud: Number(lat.toFixed(6)),
        longitud: Number(lng.toFixed(6)),
        direccion: canFill ? label! : prev.direccion,
      }
    })
  }

  const markers = ubicaciones.map((u) => ({
    id: u.ubicacionID,
    lat: u.latitud,
    lng: u.longitud,
    label: u.direccion,
  }))

  function set<K extends keyof Ubicacion>(key: K, value: Ubicacion[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" onClick={openCreate}>
              <Plus /> Nuevo punto
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                saveMutation.mutate(form)
              }}
            >
              <DialogHeader>
                <DialogTitle>Punto en el mapa / AR</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="ubicacionID">ID</Label>
                  <Input
                    id="ubicacionID"
                    value={form.ubicacionID}
                    disabled={ubicaciones.some((u) => u.ubicacionID === form.ubicacionID)}
                    onChange={(e) => set("ubicacionID", e.target.value)}
                    required
                  />
                </div>
                <MapPicker
                  search
                  height={300}
                  value={{ lat: form.latitud, lng: form.longitud }}
                  onPick={handlePick}
                  others={markers.filter((m) => m.id !== form.ubicacionID)}
                />
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="latitud">Latitud</Label>
                    <Input
                      id="latitud"
                      type="number"
                      step="0.0000001"
                      value={form.latitud}
                      onChange={(e) => set("latitud", Number(e.target.value))}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="longitud">Longitud</Label>
                    <Input
                      id="longitud"
                      type="number"
                      step="0.0000001"
                      value={form.longitud}
                      onChange={(e) => set("longitud", Number(e.target.value))}
                      required
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="direccion">Referencia / dirección</Label>
                  <Input
                    id="direccion"
                    value={form.direccion ?? ""}
                    onChange={(e) => set("direccion", e.target.value)}
                    placeholder="Ej. Plaza de Armas, frente a la Catedral"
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

      {markers.length > 0 && (
        <MapPicker
          height={260}
          others={markers}
          onSelectOther={(id) => {
            const u = ubicaciones.find((x) => x.ubicacionID === id)
            if (u) openEdit(u)
          }}
        />
      )}

      <TableToolbar
        query={table.query}
        onQuery={table.setQuery}
        placeholder="Buscar por ID o referencia…"
        shown={table.rows.length}
        total={table.total}
      />

      <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <SortHead label="ID" sortKey="id" sort={table.sort} onSort={table.toggleSort} />
            <SortHead label="Latitud" sortKey="lat" sort={table.sort} onSort={table.toggleSort} />
            <SortHead label="Longitud" sortKey="lng" sort={table.sort} onSort={table.toggleSort} />
            <SortHead label="Referencia" sortKey="ref" sort={table.sort} onSort={table.toggleSort} />
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <SkeletonRows cols={5} />}
          {table.rows.map((u) => (
            <TableRow key={u.ubicacionID} className="cursor-pointer" onClick={() => openEdit(u)}>
              <TableCell className="font-medium">{u.ubicacionID}</TableCell>
              <TableCell>{u.latitud}</TableCell>
              <TableCell>{u.longitud}</TableCell>
              <TableCell className="text-muted-foreground">{u.direccion}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-end gap-1">
                  <EditButton title={`Editar "${u.ubicacionID}"`} onClick={() => openEdit(u)} />
                  <ConfirmDeleteButton
                    description="Se eliminará este punto del mapa y del escáner AR."
                    onConfirm={() => deleteMutation.mutate(u.ubicacionID)}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
          {!isLoading && table.rows.length === 0 && (
            <EmptyRow colSpan={5}>
              {table.total === 0 ? "Sin puntos registrados todavía." : "Ningún punto coincide con la búsqueda."}
            </EmptyRow>
          )}
        </TableBody>
      </Table>
      </TableCard>
    </div>
  )
}

function empty(danzaID: string): Ubicacion {
  return { ubicacionID: "", danzaID, latitud: -13.517, longitud: -71.9782, direccion: "" }
}
