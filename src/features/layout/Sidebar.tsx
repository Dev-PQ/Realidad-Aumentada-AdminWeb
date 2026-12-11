import * as React from "react"
import { NavLink, useNavigate } from "react-router-dom"
import { ChevronDown, ChevronLeft, ChevronRight, FileIcon, Folder, LayoutDashboard, LogOut, Settings } from "lucide-react"

import { useAuth } from "@/auth/AuthContext"
import { buildMenuTree, resolveIcon, type MenuGroup } from "@/lib/menu"
import { cn } from "@/lib/utils"

function MenuGroupItem({
  group,
  sidebarOpen,
  open,
  onToggle,
}: {
  group: MenuGroup
  sidebarOpen: boolean
  open: boolean
  onToggle: () => void
}) {
  const GroupIcon = resolveIcon(group.icono, group.comando, Folder)

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        title={!sidebarOpen ? (group.nombre_Acceso ?? group.descripcion) : undefined}
        className={cn(
          "mx-2 flex w-[calc(100%-1rem)] items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors",
          "text-white/80 hover:bg-white/10 hover:text-white",
          open && sidebarOpen && "bg-white/5"
        )}
      >
        <GroupIcon className="size-4 shrink-0" />
        {sidebarOpen && (
          <>
            <span className="flex-1 truncate text-left">
              { group.nombre_Acceso?? group.descripcion}
            </span>
            <ChevronDown
              className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-180")}
            />
          </>
        )}
      </button>

      {open && sidebarOpen && (
        <div className="mb-1 mt-0.5">
          {group.children.map((child) => {
            const ChildIcon = resolveIcon(child.icono, child.comando, FileIcon)
            return (
              <NavLink
                key={child.cod_Acceso}
                to={child.comando ?? "#"}
                className={({ isActive }) =>
                  cn(
                    "mx-2 flex items-center gap-3 whitespace-nowrap rounded-md py-2 pl-9 pr-3 text-sm transition-colors",
                    isActive
                      ? "bg-white/15 font-medium text-white shadow-[inset_3px_0_0_0_#339fdf]"
                      : "text-white/55 hover:bg-white/10 hover:text-white"
                  )
                }
              >
                <ChildIcon className="size-3.5 shrink-0" />
                <span className="truncate">{child.nombre_Acceso??child.descripcion}</span>
              </NavLink>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function Sidebar() {
  const { session, logout, sidebarOpen, setSidebarOpen, selectedMenuGroup, setSelectedMenuGroup } =
    useAuth()
  const navigate = useNavigate()
  const menuTree = buildMenuTree(session?.listMenu)

  // Expande automaticamente el primer grupo nivel-0 al cargar el menu.
  React.useEffect(() => {
    if (menuTree?.length && selectedMenuGroup == null) {
      setSelectedMenuGroup(menuTree[0].cod_Acceso)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuTree])

  return (
    <>
      {/* Overlay mobile -- clic afuera cierra el sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          "relative z-20 flex h-full shrink-0 flex-col overflow-hidden bg-sidebar transition-[width] duration-200",
          sidebarOpen ? "w-60" : "w-0 lg:w-14"
        )}
      >
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3">
          <NavLink
            to="/"
            end
            title={!sidebarOpen ? "Inicio" : undefined}
            className={({ isActive }) =>
              cn(
                "mx-2 mb-1 flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-white/15 text-white shadow-[inset_3px_0_0_0_#339fdf]"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              )
            }
          >
            <LayoutDashboard className="size-4 shrink-0" />
            {sidebarOpen && <span>Inicio</span>}
          </NavLink>
          {menuTree?.length ? (
            menuTree.map((group) => (
              <MenuGroupItem
                key={group.cod_Acceso}
                group={group}
                sidebarOpen={sidebarOpen}
                open={selectedMenuGroup === group.cod_Acceso}
                onToggle={() =>
                  setSelectedMenuGroup((prev) =>
                    prev === group.cod_Acceso ? null : group.cod_Acceso
                  )
                }
              />
            ))
          ) : sidebarOpen ? (
            <p className="px-5 py-2 text-xs text-white/40">Sin accesos asignados</p>
          ) : null}
        </nav>

        <div className="border-t border-white/10 p-2">
          <div className="mb-1 flex items-center gap-3 rounded-lg bg-white/5 p-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#1470b0] to-[#339fdf] text-xs font-bold text-white">
              {session?.username?.charAt(0).toUpperCase()}
            </span>
            {sidebarOpen && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{session?.username}</p>
                  <p className="truncate text-[11px] text-white/50">Sesión activa</p>
                </div>
                <button
                  type="button"
                  title="Cerrar sesión"
                  onClick={() => {
                    logout()
                    navigate("/login", { replace: true })
                  }}
                  className="rounded-md p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="size-4" />
                </button>
              </>
            )}
          </div>
          <NavLink
            to="/configuracion"
            title={!sidebarOpen ? "Configuración" : undefined}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-white/15 text-white"
                  : "text-white/65 hover:bg-white/10 hover:text-white"
              )
            }
          >
            <Settings className="size-4 shrink-0" />
            {sidebarOpen && <span>Configuración</span>}
          </NavLink>

          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="mt-1 hidden w-full items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-white/50 transition-colors hover:bg-white/10 hover:text-white lg:flex"
          >
            {sidebarOpen ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
            {sidebarOpen && <span>Colapsar</span>}
          </button>
        </div>
      </aside>
    </>
  )
}
