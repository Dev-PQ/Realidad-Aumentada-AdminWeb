import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { listCategorias, listDistritos, saveDanza } from "@/api/danzas"
import { extractErrorMessage } from "@/api/client"
import type { Danza } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RichTextField } from "@/components/RichTextField"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function DanzaFormDialog({
  danza,
  trigger,
  onSaved,
}: {
  /** null = crear una danza nueva */
  danza: Danza | null
  trigger: React.ReactNode
  onSaved?: () => void
}) {
  const queryClient = useQueryClient()
  const [open, setOpen] = React.useState(false)
  const [form, setForm] = React.useState<Danza>(() => danza ?? emptyDanza())
  const isNew = !danza

  React.useEffect(() => {
    if (open) setForm(danza ?? emptyDanza())
  }, [open, danza])

  const { data: categorias } = useQuery({ queryKey: ["categorias"], queryFn: listCategorias })
  const { data: distritos } = useQuery({ queryKey: ["distritos"], queryFn: listDistritos })

  const saveMutation = useMutation({
    mutationFn: saveDanza,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["danzas"] })
      queryClient.invalidateQueries({ queryKey: ["danza", form.danzaID] })
      toast.success("Danza guardada")
      setOpen(false)
      onSaved?.()
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  function set<K extends keyof Danza>(key: K, value: Danza[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isNew ? "Nueva danza" : "Editar danza"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="danzaID">ID</Label>
              <Input
                id="danzaID"
                value={form.danzaID}
                disabled={!isNew}
                onChange={(e) => set("danzaID", e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="categoriaID">Categoría</Label>
              <Select value={form.categoriaID} onValueChange={(v) => set("categoriaID", v)}>
                <SelectTrigger id="categoriaID">
                  <SelectValue placeholder="Selecciona…" />
                </SelectTrigger>
                <SelectContent>
                  {categorias?.map((c) => (
                    <SelectItem key={c.categoriaID} value={c.categoriaID}>
                      {c.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 flex flex-col gap-1.5">
              <Label htmlFor="nombre">Nombre</Label>
              <Input
                id="nombre"
                value={form.nombre}
                onChange={(e) => set("nombre", e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nombreAlternativo">Nombre alternativo</Label>
              <Input
                id="nombreAlternativo"
                value={form.nombreAlternativo ?? ""}
                onChange={(e) => set("nombreAlternativo", e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="distrito">Distrito</Label>
              <Select
                value={form.distritoID != null ? String(form.distritoID) : ""}
                onValueChange={(v) => set("distritoID", Number(v))}
              >
                <SelectTrigger id="distrito">
                  <SelectValue placeholder="Selecciona…" />
                </SelectTrigger>
                <SelectContent>
                  {distritos?.map((d) => (
                    <SelectItem key={d.distritoID} value={String(d.distritoID)}>
                      {d.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 flex flex-col gap-1.5">
              <Label htmlFor="descripcion">Descripción</Label>
              <RichTextField id="descripcion" minRows={5} value={form.descripcion ?? ""} onChange={(v) => set("descripcion", v)} />
            </div>
            <div className="col-span-2 flex flex-col gap-1.5">
              <Label htmlFor="historia">Orígenes / historia</Label>
              <RichTextField id="historia" minRows={6} value={form.historia ?? ""} onChange={(v) => set("historia", v)} />
            </div>
            <div className="col-span-2 flex flex-col gap-1.5">
              <Label htmlFor="vestimenta">Vestimenta</Label>
              <RichTextField id="vestimenta" minRows={5} value={form.vestimenta ?? ""} onChange={(v) => set("vestimenta", v)} />
            </div>
            <div className="col-span-2 flex flex-col gap-1.5">
              <Label htmlFor="resolucion">Resolución (Patrimonio Cultural)</Label>
              <Input
                id="resolucion"
                value={form.resolucion ?? ""}
                onChange={(e) => set("resolucion", e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="estado">Estado</Label>
              <Select value={form.estado} onValueChange={(v) => set("estado", v as Danza["estado"])}>
                <SelectTrigger id="estado">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A">Activo (publicable)</SelectItem>
                  <SelectItem value="I">Inactivo (borrador)</SelectItem>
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
  )
}

function emptyDanza(): Danza {
  return {
    danzaID: "",
    nombre: "",
    descripcion: "",
    historia: "",
    categoriaID: "",
    nombreAlternativo: "",
    vestimenta: "",
    distritoID: null,
    resolucion: "",
    estado: "I",
    userNew: null,
    dateNew: "",
    userEdit: null,
    dateEdit: null,
    fechaUltimaSincronizacion: null,
    sincronizadoOk: null,
  }
}
