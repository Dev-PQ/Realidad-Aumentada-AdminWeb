import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { asignarAcceso, buscarAccesoPorPerfil, quitarAcceso } from "@/api/seguridad"
import { extractErrorMessage } from "@/api/client"
import type { Perfil } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"

export function PermisosDialog({
  perfil,
  open,
  onOpenChange,
}: {
  perfil: Perfil | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const { data: accesos, isLoading } = useQuery({
    queryKey: ["accesos-por-perfil", perfil?.idPerfil],
    queryFn: () => buscarAccesoPorPerfil(perfil!.idPerfil),
    enabled: open && !!perfil,
  })

  const toggleMutation = useMutation({
    mutationFn: async ({ codAcceso, assigned }: { codAcceso: string; assigned: boolean }) => {
      if (assigned) await quitarAcceso(codAcceso, perfil!.idPerfil)
      else await asignarAcceso(codAcceso, perfil!.idPerfil)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accesos-por-perfil", perfil?.idPerfil] })
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Permisos de "{perfil?.des_Perfil}"</DialogTitle>
          <DialogDescription>
            Marca los accesos que puede usar este perfil.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          {isLoading && <p className="text-sm text-muted-foreground">Cargando…</p>}
          {accesos?.map((a) => {
            const assigned = a.idPerfil === 1
            return (
              <div key={a.cod_Acceso} className="flex items-center gap-2">
                <Checkbox
                  id={`acc-${a.cod_Acceso}`}
                  checked={assigned}
                  disabled={toggleMutation.isPending}
                  onCheckedChange={() =>
                    toggleMutation.mutate({ codAcceso: a.cod_Acceso, assigned })
                  }
                />
                <Label htmlFor={`acc-${a.cod_Acceso}`} className="font-normal">
                  {a.nombre_Acceso}{" "}
                  <span className="text-xs text-muted-foreground">({a.cod_Acceso})</span>
                </Label>
              </div>
            )
          })}
          {!isLoading && accesos?.length === 0 && (
            <p className="text-sm text-muted-foreground">No hay accesos definidos todavía.</p>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
