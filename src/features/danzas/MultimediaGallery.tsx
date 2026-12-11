import * as React from "react"
import { Eye, GripVertical } from "lucide-react"

import type { Multimedia } from "@/api/types"
import { Badge } from "@/components/ui/badge"
import { ConfirmDeleteButton } from "@/components/confirm-delete-button"
import { EditButton } from "@/components/edit-button"
import { cn } from "@/lib/utils"
import { MediaPreview, MediaSize } from "./MediaPreview"

// Galeria con miniaturas grandes. Se reordena arrastrando una tarjeta sobre otra.
export function MultimediaGallery({
  rows,
  canReorder,
  onReorder,
  onView,
  onEdit,
  onDelete,
}: {
  rows: Multimedia[]
  canReorder: boolean
  onReorder: (fromID: number, toID: number) => void
  onView: (m: Multimedia) => void
  onEdit: (m: Multimedia) => void
  onDelete: (m: Multimedia) => void
}) {
  const [dragID, setDragID] = React.useState<number | null>(null)
  const [overID, setOverID] = React.useState<number | null>(null)

  return (
    <div className="flex flex-col gap-2">
      {canReorder && rows.length > 1 && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <GripVertical className="size-3.5" /> Arrastra las tarjetas para cambiar el orden.
        </p>
      )}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {rows.map((m) => (
          <div
            key={m.multimediaID}
            draggable={canReorder}
            onDragStart={(e) => {
              setDragID(m.multimediaID)
              e.dataTransfer.effectAllowed = "move"
              e.dataTransfer.setData("text/plain", String(m.multimediaID))
            }}
            onDragOver={(e) => {
              if (dragID == null) return // arrastre de archivos: lo maneja el contenedor
              e.preventDefault()
              setOverID(m.multimediaID)
            }}
            onDrop={(e) => {
              if (dragID == null) return
              e.preventDefault()
              e.stopPropagation()
              if (dragID !== m.multimediaID) onReorder(dragID, m.multimediaID)
              setDragID(null)
              setOverID(null)
            }}
            onDragEnd={() => {
              setDragID(null)
              setOverID(null)
            }}
            className={cn(
              "group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg",
              canReorder && "cursor-grab active:cursor-grabbing",
              dragID === m.multimediaID && "opacity-40",
              overID === m.multimediaID && dragID !== m.multimediaID && "ring-2 ring-primary"
            )}
          >
            <button type="button" onClick={() => onView(m)} className="relative block text-left">
              <MediaPreview
                large
                multimediaID={m.multimediaID}
                tipo={m.tipo}
                hasFile={m.binArchivoDanza}
                className="h-40 rounded-none border-0"
              />
              <span className="absolute inset-0 grid place-items-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
                <Eye className="size-6" />
              </span>
            </button>
            <span className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-black/60 text-[11px] font-semibold text-white backdrop-blur">
              {m.orden}
            </span>
            <div className="flex flex-1 flex-col gap-2 p-3">
              <p className="truncate font-mono text-xs" title={m.url}>
                {m.url}
              </p>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline">{m.tipo}</Badge>
                <span className="text-xs text-muted-foreground">
                  <MediaSize multimediaID={m.multimediaID} tipo={m.tipo} hasFile={m.binArchivoDanza} />
                </span>
              </div>
              <div className="mt-auto flex justify-end gap-1">
                <EditButton title={`Editar "${m.url}"`} onClick={() => onEdit(m)} />
                <ConfirmDeleteButton
                  description="Se eliminará este archivo de la danza."
                  onConfirm={() => onDelete(m)}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
