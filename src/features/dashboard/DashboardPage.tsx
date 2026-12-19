import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { Link } from "react-router-dom"
import {
  AlertTriangle,
  ArrowRight,
  Box,
  CheckCircle2,
  FileEdit,
  Image as ImageIcon,
  MapPin,
  Music,
  RefreshCw,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"

import { extractErrorMessage } from "@/api/client"
import { sincronizarDanza } from "@/api/danzas"
import type { Danza } from "@/api/types"
import { useAuth } from "@/auth/AuthContext"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { CompletitudBar } from "@/components/maintenance/CompletitudBar"
import { calcCompletitud, isPendienteSync } from "@/lib/danza-estado"
import { cn } from "@/lib/utils"
import { useCatalogo } from "../danzas/use-danza-data"

export function DashboardPage() {
  const { session } = useAuth()
  const { danzas, multimedia, ubicaciones, categorias, isLoading } = useCatalogo()

  const lista = (danzas ?? []).map((d) => {
    const c = calcCompletitud(
      d,
      multimedia.filter((m) => m.danzaID === d.danzaID),
      ubicaciones.filter((u) => u.danzaID === d.danzaID)
    )
    return { d, c, pendiente: isPendienteSync(d) }
  })

  const activas = lista.filter((x) => x.d.estado === "A").length
  const porSincronizar = lista.filter((x) => x.pendiente).map((x) => x.d)
  const pendientes = porSincronizar.length

  const queryClient = useQueryClient()
  // Una por una: si alguna falla, las demas se publican igual.
  const syncAll = useMutation({
    mutationFn: async (items: Danza[]) => {
      const errores: string[] = []
      for (const d of items) {
        try {
          await sincronizarDanza(d.danzaID)
        } catch (err) {
          errores.push(`${d.nombre}: ${extractErrorMessage(err, "No se pudo sincronizar")}`)
        }
      }
      return { total: items.length, errores }
    },
    onSuccess: ({ total, errores }) => {
      queryClient.invalidateQueries({ queryKey: ["danzas"] })
      queryClient.invalidateQueries({ queryKey: ["danza"] })
      const ok = total - errores.length
      if (ok) toast.success(`${ok} danza${ok !== 1 ? "s" : ""} sincronizada${ok !== 1 ? "s" : ""}`)
      errores.forEach((e) => toast.error(e))
    },
  })

  const [confirmarSync, setConfirmarSync] = useState(false)
  const promedio = lista.length ? Math.round(lista.reduce((a, x) => a + x.c.pct, 0) / lista.length) : 0

  const porCategoria = categorias
    .map((c) => ({ nombre: c.nombre, n: lista.filter((x) => x.d.categoriaID === c.categoriaID).length }))
    .filter((c) => c.n > 0)
    .sort((a, b) => b.n - a.n)
  const maxCat = Math.max(1, ...porCategoria.map((c) => c.n))

  const atencion = lista
    .filter((x) => x.pendiente || x.c.pct < 100)
    .sort((a, b) => a.c.pct - b.c.pct)
    .slice(0, 6)
  const recientes = lista
    .slice()
    .sort((a, b) => +new Date(b.d.dateEdit ?? b.d.dateNew ?? 0) - +new Date(a.d.dateEdit ?? a.d.dateNew ?? 0))
    .slice(0, 5)

  const hoy = new Date().toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" })

  const kpis = [
    { label: "Danzas", value: lista.length, icon: Sparkles, tone: "text-sky-500" },
    { label: "Activas", value: activas, icon: CheckCircle2, tone: "text-emerald-500" },
    { label: "Borradores", value: lista.length - activas, icon: FileEdit, tone: "text-slate-400" },
    { label: "Por sincronizar", value: pendientes, icon: RefreshCw, tone: "text-amber-500" },
  ]
  const contenido = [
    { label: "Imágenes", value: multimedia.filter((m) => m.tipo === "ImagenCarrusel").length, icon: ImageIcon },
    { label: "Modelos 3D", value: multimedia.filter((m) => m.tipo === "Modelo3D").length, icon: Box },
    { label: "Audios", value: multimedia.filter((m) => m.tipo === "AudioQuechua" || m.tipo === "Musica").length, icon: Music },
    { label: "Puntos", value: ubicaciones.length, icon: MapPin },
  ]

  return (
    <div className="fade-in flex flex-col gap-6">
      {/* Bienvenida */}
      <section className="relative isolate overflow-hidden rounded-2xl bg-[#0a1b30] p-6 text-white shadow-xl ring-1 ring-white/10 md:p-8">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#0a1b30] via-[#0f2a4a] to-[#134a7c]" />
        <div
          className="absolute inset-0 -z-10 opacity-60"
          style={{
            backgroundImage:
              "linear-gradient(rgba(51,159,223,.10) 1px, transparent 1px), linear-gradient(90deg, rgba(51,159,223,.10) 1px, transparent 1px)",
            backgroundSize: "36px 36px",
            maskImage: "radial-gradient(ellipse at 80% 30%, black, transparent 70%)",
          }}
        />
        <div className="blob-blue absolute -right-20 -top-20 -z-10 size-72 rounded-full bg-[#339fdf]/30 blur-3xl" />
        <p className="text-xs font-medium uppercase tracking-widest text-sky-300/90 first-letter:uppercase">{hoy}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
          Hola, {session?.username} <span className="text-sky-300">👋</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm text-sky-100/75">
          {pendientes > 0
            ? `Tienes ${pendientes} danza${pendientes !== 1 ? "s" : ""} con cambios por sincronizar hacia la app.`
            : "Todo está al día: no hay danzas pendientes de sincronizar."}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to="/danzas" className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm font-medium ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20">
            Ver danzas <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <ConfirmDialog
        open={confirmarSync}
        onOpenChange={setConfirmarSync}
        icon={RefreshCw}
        title="Sincronizar danzas"
        description={
          pendientes === 1
            ? "Se publicará en la app la siguiente danza:"
            : `Se publicarán en la app las siguientes ${pendientes} danzas:`
        }
        confirmLabel="Sincronizar"
        onConfirm={() => syncAll.mutate(porSincronizar)}
      >
        <ul className="mt-3 max-h-56 divide-y overflow-y-auto rounded-lg border text-sm">
          {porSincronizar.map((d) => (
            <li key={d.danzaID} className="px-3 py-2">
              {d.nombre}
            </li>
          ))}
        </ul>
      </ConfirmDialog>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, tone }) => {
          const esSync = label === "Por sincronizar" && pendientes > 0
          const Card = esSync ? "button" : "div"
          return (
            <Card
              key={label}
              {...(esSync ? { type: "button" as const, onClick: () => setConfirmarSync(true), disabled: syncAll.isPending } : {})}
              className={cn(
                "group rounded-2xl border bg-card p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
                esSync && "cursor-pointer border-amber-400/60 hover:border-amber-500 disabled:cursor-wait disabled:opacity-70"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
                <Icon className={cn("size-5 transition group-hover:scale-110", tone, esSync && syncAll.isPending && "animate-spin")} />
              </div>
              {isLoading ? <Skeleton className="mt-3 h-8 w-16" /> : <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>}
              {esSync && (
                <p className="mt-1 text-xs font-medium text-amber-600">
                  {syncAll.isPending ? "Sincronizando…" : "Clic para sincronizar todas"}
                </p>
              )}
            </Card>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Categorias */}
        <section className="rounded-2xl border bg-card p-5 shadow-sm lg:col-span-1">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground/80">Danzas por categoría</h2>
          <div className="mt-4 flex flex-col gap-3">
            {isLoading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-6 w-full" />)}
            {porCategoria.map((c) => (
              <div key={c.nombre} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm">
                  <span>{c.nombre}</span>
                  <span className="tabular-nums text-muted-foreground">{c.n}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1470b0] to-[#339fdf] transition-all duration-700"
                    style={{ width: `${(c.n / maxCat) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {!isLoading && porCategoria.length === 0 && <p className="text-sm text-muted-foreground">Sin datos todavía.</p>}
          </div>

          <h2 className="mt-8 text-sm font-semibold uppercase tracking-wider text-foreground/80">Contenido cargado</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {contenido.map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
                <Icon className="size-4 text-primary" />
                <div>
                  <p className="text-lg font-semibold leading-none tabular-nums">{value}</p>
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5">
            <CompletitudBar pct={promedio} />
            <p className="mt-1 text-[11px] text-muted-foreground">Completitud promedio de todas las danzas</p>
          </div>
        </section>

        {/* Atencion */}
        <section className="rounded-2xl border bg-card p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-amber-500" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground/80">Requieren atención</h2>
          </div>
          <ul className="mt-4 flex flex-col divide-y">
            {isLoading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="my-2 h-12 w-full" />)}
            {atencion.map(({ d, c, pendiente }) => (
              <li key={d.danzaID}>
                <Link to={`/danzas/${d.danzaID}`} className="flex items-center gap-4 rounded-lg px-2 py-3 transition hover:bg-muted/60">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{d.nombre}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {c.items.filter((i) => !i.ok).length
                        ? `Falta: ${c.items.filter((i) => !i.ok).map((i) => i.label).join(", ")}`
                        : "Contenido completo"}
                    </p>
                  </div>
                  {pendiente && (
                    <span className="hidden rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-600 dark:text-amber-300 sm:inline">
                      Por sincronizar
                    </span>
                  )}
                  <CompletitudBar pct={c.pct} items={c.items} className="w-28 shrink-0" />
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
            {!isLoading && atencion.length === 0 && (
              <li className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                <CheckCircle2 className="size-8 text-emerald-500" />
                Todas las danzas están completas y sincronizadas.
              </li>
            )}
          </ul>

          <h2 className="mt-8 text-sm font-semibold uppercase tracking-wider text-foreground/80">Editadas recientemente</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {recientes.map(({ d }) => (
              <li key={d.danzaID}>
                <Link to={`/danzas/${d.danzaID}`} className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm transition hover:border-primary/40 hover:bg-muted/50">
                  <span className="truncate font-medium">{d.nombre}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(d.dateEdit ?? d.dateNew).toLocaleDateString("es-PE", { day: "2-digit", month: "short" })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
