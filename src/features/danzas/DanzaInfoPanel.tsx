import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Box,
  CalendarClock,
  ChevronDown,
  FileText,
  ListChecks,
  Image as ImageIcon,
  Landmark,
  MapPin,
  Music,
  ScrollText,
  Shirt,
  Tag,
} from "lucide-react"

import { listCategorias, listMultimedia, listUbicaciones } from "@/api/danzas"
import { CompletitudBar, CompletitudList } from "@/components/maintenance/CompletitudBar"
import { calcCompletitud, isPendienteSync } from "@/lib/danza-estado"
import { useCover } from "./use-danza-data"
import { MapPicker } from "./MapPicker"
import { RichText } from "@/components/RichText"
import type { Danza } from "@/api/types"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Datos derivados: portada + contadores
// ---------------------------------------------------------------------------
function useDanzaMedia(danzaID: string) {
  const { data: multimedia } = useQuery({ queryKey: ["multimedia"], queryFn: listMultimedia })
  const { data: ubicaciones } = useQuery({ queryKey: ["ubicaciones"], queryFn: listUbicaciones })

  const items = (multimedia ?? []).filter((m) => m.danzaID === danzaID)
  const cover = items
    .filter((m) => m.tipo === "ImagenCarrusel" && m.binArchivoDanza)
    .sort((a, b) => a.orden - b.orden)[0]

  return {
    media: items,
    ubic: (ubicaciones ?? []).filter((u) => u.danzaID === danzaID),
    coverID: cover?.multimediaID,
    stats: {
      puntos: (ubicaciones ?? []).filter((u) => u.danzaID === danzaID).length,
      imagenes: items.filter((m) => m.tipo === "ImagenCarrusel").length,
      modelos: items.filter((m) => m.tipo === "Modelo3D").length,
      audios: items.filter((m) => m.tipo === "AudioQuechua" || m.tipo === "Musica").length,
    },
  }
}

// ---------------------------------------------------------------------------
// Hero
// ---------------------------------------------------------------------------
export function DanzaHero({
  danza,
  distrito,
  actions,
  back,
}: {
  danza: Danza
  distrito?: string | null
  actions: React.ReactNode
  back: React.ReactNode
}) {
  const { coverID, stats, media, ubic } = useDanzaMedia(danza.danzaID)
  const cover = useCover(coverID, 1280)
  const comp = calcCompletitud(danza, media, ubic)
  const pendiente = isPendienteSync(danza)
  const activo = danza.estado === "A"
  const { data: categorias } = useQuery({ queryKey: ["categorias"], queryFn: listCategorias })
  const categoria = categorias?.find((c) => c.categoriaID === danza.categoriaID)

  const tiles = [
    { icon: MapPin, label: "Puntos", value: stats.puntos },
    { icon: ImageIcon, label: "Imágenes", value: stats.imagenes },
    { icon: Box, label: "Modelos 3D", value: stats.modelos },
    { icon: Music, label: "Audios", value: stats.audios },
  ]

  return (
    <section className="fade-in relative isolate overflow-hidden rounded-2xl bg-[#0a1b30] text-white shadow-xl ring-1 ring-white/10">
      {cover && (
        <img
          src={cover}
          alt=""
          className="absolute inset-y-0 right-0 -z-30 h-full w-full object-cover opacity-45 transition-transform duration-[2000ms] hover:scale-105 md:w-3/5"
        />
      )}
      <div className="absolute inset-0 -z-20 bg-gradient-to-r from-[#0a1b30] via-[#0a1b30]/85 to-[#0a1b30]/10" />
      <div
        className="absolute inset-0 -z-10 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(rgba(51,159,223,.10) 1px, transparent 1px), linear-gradient(90deg, rgba(51,159,223,.10) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
          maskImage: "radial-gradient(ellipse at 20% 40%, black, transparent 75%)",
        }}
      />
      <div className="blob-blue absolute -left-24 -top-24 -z-10 size-72 rounded-full bg-[#339fdf]/25 blur-3xl" />

      <div className="flex flex-col gap-6 p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {back}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-widest text-sky-300/90">
                <span className="font-mono">{danza.danzaID}</span>
                <span className="text-white/30">/</span>
                <span>{categoria?.nombre ?? "—"}</span>
              </div>
              <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{danza.nombre}</h1>
              {danza.nombreAlternativo && (
                <p className="text-sm text-sky-100/70">{danza.nombreAlternativo}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <GlassChip>
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      activo ? "bg-emerald-400 shadow-[0_0_8px_2px] shadow-emerald-400/60" : "bg-amber-400"
                    )}
                  />
                  {activo ? "Activo" : "Borrador"}
                </GlassChip>
                {pendiente && (
                  <GlassChip>
                    <span className="size-1.5 animate-pulse rounded-full bg-amber-400" /> Por sincronizar
                  </GlassChip>
                )}
                {distrito && (
                  <GlassChip>
                    <MapPin className="size-3" /> {distrito}
                  </GlassChip>
                )}
                {danza.resolucion && (
                  <GlassChip>
                    <Landmark className="size-3" /> Patrimonio declarado
                  </GlassChip>
                )}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">{actions}</div>
        </div>

        <div className="flex flex-wrap items-end gap-4">
        <div className="grid flex-1 grid-cols-2 gap-3 md:max-w-2xl md:grid-cols-4">
          {tiles.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="group rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur-md transition hover:border-sky-300/40 hover:bg-white/10"
            >
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-sky-200/70">
                <Icon className="size-3.5" /> {label}
              </div>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
        <CompletitudBar light pct={comp.pct} items={comp.items} className="w-48" />
        </div>
      </div>
    </section>
  )
}

function GlassChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs backdrop-blur-md">
      {children}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Cuerpo de la pestana Info
// ---------------------------------------------------------------------------
export function DanzaInfo({ danza, distrito }: { danza: Danza; distrito?: string | null }) {
  const { media, ubic } = useDanzaMedia(danza.danzaID)
  const comp = calcCompletitud(danza, media, ubic)
  const { data: categorias } = useQuery({ queryKey: ["categorias"], queryFn: listCategorias })
  const categoria = categorias?.find((c) => c.categoriaID === danza.categoriaID)
  return (
    <div className="fade-in grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex flex-col gap-5">
        <TextCard icon={FileText} title="Descripción" text={danza.descripcion} />
        <TextCard icon={ScrollText} title="Orígenes / historia" text={danza.historia} />
        <TextCard icon={Shirt} title="Vestimenta" text={danza.vestimenta} />
      </div>

      <aside className="flex flex-col gap-5 lg:sticky lg:top-4 lg:self-start">
        <Card title="Ficha" icon={Tag}>
          <Row label="Categoría" value={categoria?.nombre} hint={categoria?.descripcion} />
          <Row label="Distrito" value={distrito} />
          <Row label="Resolución" value={danza.resolucion} />
        </Card>
        <SyncCard danza={danza} />
        <Card title={`Completitud · ${comp.pct}%`} icon={ListChecks}>
          <CompletitudList items={comp.items} />
        </Card>
        {ubic.length > 0 && (
          <Card title="Ubicación" icon={MapPin}>
            <MapPicker
              height={180}
              others={ubic.map((u) => ({ id: u.ubicacionID, lat: u.latitud, lng: u.longitud, label: u.direccion }))}
            />
          </Card>
        )}
      </aside>
    </div>
  )
}

function Card({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: React.ComponentType<{ className?: string }>
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm transition hover:shadow-md">
      <header className="mb-3 flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-[#1470b0] to-[#339fdf] text-white shadow-sm shadow-sky-500/30">
          <Icon className="size-4" />
        </span>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground/80">{title}</h2>
      </header>
      {children}
    </section>
  )
}

function Row({ label, value, hint }: { label: string; value?: string | null; hint?: string | null }) {
  return (
    <div className="flex flex-col gap-0.5 border-t py-2.5 first:border-t-0 first:pt-0 last:pb-0">
      <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="text-sm">{value || "—"}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  )
}

function SyncCard({ danza }: { danza: Danza }) {
  const last = danza.fechaUltimaSincronizacion ? new Date(danza.fechaUltimaSincronizacion) : null
  const ok = danza.sincronizadoOk
  const pendiente = isPendienteSync(danza)
  return (
    <Card title="Sincronización" icon={CalendarClock}>
      <div className="flex items-center gap-2 text-sm">
        <span
          className={cn(
            "size-2 rounded-full",
            !last ? "bg-muted-foreground/40" : ok === false ? "bg-red-500" : "bg-emerald-500 shadow-[0_0_8px_2px] shadow-emerald-500/40"
          )}
        />
        {!last ? "Nunca sincronizada" : ok === false ? "Última sincronización con error" : pendiente ? "Hay cambios sin publicar" : "Publicada en la app"}
      </div>
      {last && (
        <p className="mt-2 text-xs text-muted-foreground">
          {last.toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" })}
          {" · "}
          {last.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
        </p>
      )}
    </Card>
  )
}

// Texto largo: las lineas con "•" o "-" se muestran como lista; si es muy
// extenso se colapsa con degradado y boton "Leer mas".
function TextCard({
  icon,
  title,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  text: string | null
}) {
  const [open, setOpen] = React.useState(false)
  const long = (text?.length ?? 0) > 700

  return (
    <Card title={title} icon={icon}>
      {text ? (
        <>
          <div
            className={cn(
              "relative text-[15px] leading-relaxed text-foreground/85",
              long && !open && "max-h-52 overflow-hidden"
            )}
          >
            <RichText text={text} />
            {long && !open && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-card to-transparent" />
            )}
          </div>
          {long && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              {open ? "Mostrar menos" : "Leer más"}
              <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
            </button>
          )}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Sin información todavía.</p>
      )}
    </Card>
  )
}
