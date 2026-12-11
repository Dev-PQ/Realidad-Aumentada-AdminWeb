import {
  Music4,
  Tags,
  Users,
  ShieldCheck,
  KeyRound,
  Settings,
  type LucideIcon,
} from "lucide-react"

import { getIconComponent } from "@/lib/icons"
import type { Acceso } from "@/api/types"

export interface MenuGroup extends Acceso {
  children: Acceso[]
}

// Fallback por ruta para Acceso creados antes de que existiera el selector
// de icono (Acceso.Icono null/""): mismo icono que ya tenia cada pantalla.
const ROUTE_ICON_MAP: Record<string, LucideIcon> = {
  "/danzas": Music4,
  "/categorias": Tags,
  "/usuarios": Users,
  "/perfiles": ShieldCheck,
  "/accesos": KeyRound,
  "/configuracion": Settings,
}

export function resolveIcon(
  icono: string | null | undefined,
  comando: string | null | undefined,
  fallback: LucideIcon
): LucideIcon {
  return getIconComponent(icono) ?? (comando ? ROUTE_ICON_MAP[comando] : undefined) ?? fallback
}

/**
 * Construye el arbol de menu desde listMenu (login response).
 *
 * Regla de agrupacion (misma convencion que GestDocu_Minsur_Web): el padre
 * de un item con cod_Acceso "10100" es el nivel-0 cuyo cod_Acceso resulta de
 * floor(10100 / 1000) * 1000 = "10000".
 *
 * Devuelve null si no hay accesos nivel-0 activos (aun no se cargaron
 * "grupos" en /accesos) -- el caller debe caer al menu hardcodeado.
 */
export function buildMenuTree(listMenu?: Acceso[] | null): MenuGroup[] | null {
  if (!listMenu?.length) return null

  const activos = listMenu.filter((m) => m.estado === "A")
  const padres = activos
    .filter((m) => m.nivel === 0)
    .sort((a, b) => Number(a.cod_Acceso) - Number(b.cod_Acceso))

  if (!padres.length) return null

  const hijos = activos.filter((m) => m.nivel !== 0)

  return padres.map((padre) => {
    const padCod = Number(padre.cod_Acceso)
    const children = hijos
      .filter((h) => Math.floor(Number(h.cod_Acceso) / 1000) * 1000 === padCod)
      .sort((a, b) => Number(a.cod_Acceso) - Number(b.cod_Acceso))
    return { ...padre, children }
  })
}

/**
 * true si algun Acceso hoja (nivel != 0, activo) del listMenu del perfil
 * apunta a esta ruta o a un padre de ella (ej. comando "/danzas" cubre
 * tambien "/danzas/:danzaID"). Usado por ProtectedRoute para bloquear el
 * acceso directo por URL a vistas que el perfil no tiene asignadas, aunque
 * el usuario este autenticado.
 */
export function hasRouteAccess(pathname: string, listMenu?: Acceso[] | null): boolean {
  if (!listMenu?.length) return false
  return listMenu.some(
    (m) =>
      m.nivel !== 0 &&
      m.estado === "A" &&
      m.comando &&
      (pathname === m.comando || pathname.startsWith(`${m.comando}/`))
  )
}
