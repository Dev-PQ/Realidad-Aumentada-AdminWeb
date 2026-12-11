import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Images, Info, MapPin, RefreshCw } from "lucide-react"
import { toast } from "sonner"

import { getDanza, listDistritos, sincronizarDanza } from "@/api/danzas"
import { extractErrorMessage } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DanzaFormDialog } from "./DanzaFormDialog"
import { UbicacionesTab } from "./UbicacionesTab"
import { MultimediaTab } from "./MultimediaTab"
import { DanzaHero, DanzaInfo } from "./DanzaInfoPanel"
import { isPendienteSync } from "@/lib/danza-estado"

export function DanzaDetailPage() {
  const { danzaID } = useParams<{ danzaID: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: danza, isLoading } = useQuery({
    queryKey: ["danza", danzaID],
    queryFn: () => getDanza(danzaID!),
    enabled: !!danzaID,
  })

  const { data: distritos } = useQuery({ queryKey: ["distritos"], queryFn: listDistritos })

  const syncMutation = useMutation({
    mutationFn: () => sincronizarDanza(danzaID!),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["danza", danzaID] })
      queryClient.invalidateQueries({ queryKey: ["danzas"] })
      toast.success(res?.message ?? "Danza publicada — ya se ve en la app")
    },
    onError: (err) => toast.error(extractErrorMessage(err, "No se pudo sincronizar")),
  })

  if (isLoading || !danza) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-12 w-96 rounded-xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    )
  }

  const distrito = distritos?.find((d) => d.distritoID === danza.distritoID)?.nombre ?? null

  return (
    <div className="flex flex-col gap-6">
      <DanzaHero
        danza={danza}
        distrito={distrito}
        back={
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10 hover:text-white"
            onClick={() => navigate("/danzas")}
          >
            <ArrowLeft className="size-4" />
          </Button>
        }
        actions={
          <>
            <DanzaFormDialog
              danza={danza}
              trigger={
                <Button className="border border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20">
                  Editar
                </Button>
              }
            />
            <Button
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
              className={isPendienteSync(danza) ? "ring-2 ring-amber-400/70 ring-offset-2 ring-offset-[#0a1b30] animate-pulse" : ""}
            >
              <RefreshCw className={syncMutation.isPending ? "animate-spin" : ""} />
              Sincronizar
            </Button>
          </>
        }
      />

      {danza.estado !== "A" && (
        <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Esta danza está en borrador (Estado = Inactivo). Solo las danzas Activas se pueden
          sincronizar hacia la app.
        </p>
      )}

      <Tabs defaultValue="info">
        <TabsList className="h-auto w-full justify-start gap-1 rounded-xl border bg-card p-1.5 shadow-sm sm:w-fit">
          {[
            { value: "info", label: "Info", icon: Info },
            { value: "ubicaciones", label: "Puntos en el mapa", icon: MapPin },
            { value: "multimedia", label: "Multimedia", icon: Images },
          ].map(({ value, label, icon: Icon }) => (
            <TabsTrigger
              key={value}
              value={value}
              className="flex-none gap-2 rounded-lg px-4 py-2.5 text-[15px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground data-[state=active]:bg-gradient-to-br data-[state=active]:from-[#1470b0] data-[state=active]:to-[#339fdf] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-sky-500/30"
            >
              <Icon className="size-4" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="info" className="pt-4">
          <DanzaInfo danza={danza} distrito={distrito} />
        </TabsContent>

        <TabsContent value="ubicaciones">
          <UbicacionesTab danzaID={danza.danzaID} />
        </TabsContent>

        <TabsContent value="multimedia">
          <MultimediaTab danzaID={danza.danzaID} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
