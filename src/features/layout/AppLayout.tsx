import { Outlet } from "react-router-dom"

import { Header } from "@/features/layout/Header"
import { Sidebar } from "@/features/layout/Sidebar"

// La pagina no hace scroll: cabecera y menu quedan fijos al alto de la ventana
// y solo el cuerpo (main) se desplaza.
export function AppLayout() {
  return (
    <div className="flex h-svh flex-col overflow-hidden">
      <Header />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-muted/50 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
