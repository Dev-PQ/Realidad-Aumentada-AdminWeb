import { icons, type LucideIcon } from "lucide-react"

// El nombre guardado en Acceso.Icono es exactamente la clave de este
// registro (ej. "Music4", "KeyRound") -- lo que el admin elige en
// IconPicker es lo que se manda tal cual en el request y se resuelve aca
// al recuperar.
export const ICON_NAMES = Object.keys(icons).sort() as (keyof typeof icons)[]

export function getIconComponent(name: string | null | undefined): LucideIcon | null {
  if (!name) return null
  return (icons as Record<string, LucideIcon>)[name] ?? null
}
