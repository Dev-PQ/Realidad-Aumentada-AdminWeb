import * as React from "react"
import { NavLink, useNavigate } from "react-router-dom"
import { Bell, ChevronDown, Folder, LogOut, Menu, Moon, Search, Sun } from "lucide-react"
import { useQuery } from "@tanstack/react-query"

import { useAuth } from "@/auth/AuthContext"
import { buildMenuTree, resolveIcon } from "@/lib/menu"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { listDanzas } from "@/api/danzas"
import { isPendienteSync } from "@/lib/danza-estado"
import { useTheme } from "@/hooks/use-theme"
import { CommandPalette } from "./CommandPalette"

export function Header() {
  const { session, logout, setSidebarOpen, selectedMenuGroup, setSelectedMenuGroup } = useAuth()
  const navigate = useNavigate()
  const [showUser, setShowUser] = React.useState(false)
  const userRef = React.useRef<HTMLDivElement>(null)
  const { theme, toggle } = useTheme()
  const [paletteOpen, setPaletteOpen] = React.useState(false)
  const { data: danzas } = useQuery({ queryKey: ["danzas"], queryFn: listDanzas })
  const pendientes = danzas?.filter(isPendienteSync).length ?? 0

  // Ctrl/Cmd+K o "/" (fuera de campos de texto) abren el buscador global.
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement
      const typing = t.matches?.("input, textarea, select, [contenteditable]")
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  const menuTree = buildMenuTree(session?.listMenu)

  React.useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (userRef.current && !userRef.current.contains(e.target as Node)) setShowUser(false)
    }
    document.addEventListener("mousedown", onClickOutside)
    return () => document.removeEventListener("mousedown", onClickOutside)
  }, [])

  function handleSelectGroup(cod: string) {
    setSelectedMenuGroup(cod)
    setSidebarOpen(true)
  }

  function handleLogout() {
    setShowUser(false)
    logout()
    navigate("/login", { replace: true })
  }

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-background px-4 shadow-sm">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={() => setSidebarOpen((v) => !v)}
      >
        <Menu className="size-5" />
      </Button>

      <NavLink to="/" className="mr-2 flex items-center gap-2">
        <div className="flex size-7 items-center justify-center rounded-md bg-sidebar">
          <Folder className="size-4 text-white" />
        </div>
        <span className="hidden text-sm font-bold text-sidebar dark:text-sky-200 sm:block">Danzas del Cusco</span>
      </NavLink>

      {/* Accesos rapidos a los grupos nivel-0 del menu dinamico -- vacio
          mientras no existan Accesos nivel:0 (ver src/lib/menu.ts) */}
      {menuTree && (
        <nav className="flex flex-1 items-center justify-center gap-1 overflow-x-auto">
          {menuTree.map((group) => {
            const GroupIcon = resolveIcon(group.icono, group.comando, Folder)
            const active = selectedMenuGroup === group.cod_Acceso
            return (
              <button
                key={group.cod_Acceso}
                type="button"
                onClick={() => handleSelectGroup(group.cod_Acceso)}
                title={group.nombre_Acceso??group.descripcion}
                className={cn(
                  "flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar/10 text-sidebar dark:bg-white/10 dark:text-sky-200"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <GroupIcon className="size-4 shrink-0" />
                <span className="hidden xl:inline">{group.nombre_Acceso ?? group.descripcion}</span>
              </button>
            )
          })}
        </nav>
      )}

      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className="ml-auto hidden items-center gap-2 rounded-lg border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground transition hover:border-primary/40 hover:text-foreground md:flex"
      >
        <Search className="size-3.5" /> Buscar…
        <kbd className="rounded border bg-background px-1.5 py-0.5 text-[10px]">Ctrl K</kbd>
      </button>
      <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setPaletteOpen(true)}>
        <Search className="size-5" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        className="text-muted-foreground"
        onClick={toggle}
        title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
      >
        {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
      </Button>

      <Button
        variant="ghost"
        size="icon"
        className="relative text-muted-foreground"
        onClick={() => navigate("/")}
        title={pendientes ? `${pendientes} danza(s) pendientes de sincronizar` : "Sin pendientes"}
      >
        <Bell className="size-5" />
        {pendientes > 0 && (
          <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-amber-500 px-1 text-[10px] font-bold leading-4 text-white">
            {pendientes}
          </span>
        )}
      </Button>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />

      <div className="relative" ref={userRef}>
        <button
          type="button"
          onClick={() => setShowUser((v) => !v)}
          className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {session?.username?.charAt(0).toUpperCase()}
          </span>
          <span className="hidden text-xs font-medium sm:block">{session?.username}</span>
          <ChevronDown className="size-4 text-muted-foreground" />
        </button>

        {showUser && (
          <div className="absolute right-0 top-10 z-50 w-48 rounded-md border bg-popover py-1 shadow-md">
            <NavLink
              to="/configuracion"
              onClick={() => setShowUser(false)}
              className="block px-3 py-2 text-sm hover:bg-accent"
            >
              Configuración
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-destructive hover:bg-accent"
            >
              <LogOut className="size-4" />
              Cerrar sesión
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
