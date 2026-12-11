import type { EstadoAI } from "@/api/types"

export function estadoLabel(estado: EstadoAI): string {
  return estado === "A" ? "Activo" : "Inactivo"
}

export function estadoBadgeVariant(estado: EstadoAI): "success" | "secondary" {
  return estado === "A" ? "success" : "secondary"
}
