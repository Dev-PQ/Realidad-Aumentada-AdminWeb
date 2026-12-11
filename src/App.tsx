import * as React from "react"
import { Navigate, Route, Routes } from "react-router-dom"

import { ProtectedRoute } from "@/routes/ProtectedRoute"
import { AppLayout } from "@/features/layout/AppLayout"
import { LoginPage } from "@/features/auth/LoginPage"
import { CategoriasPage } from "@/features/categorias/CategoriasPage"
import { DashboardPage } from "@/features/dashboard/DashboardPage"
import { DanzasListPage } from "@/features/danzas/DanzasListPage"
const DanzaDetailPage = React.lazy(() =>
  import("@/features/danzas/DanzaDetailPage").then((m) => ({ default: m.DanzaDetailPage }))
)
import { UsuariosPage } from "@/features/usuarios/UsuariosPage"
import { PerfilesPage } from "@/features/perfiles/PerfilesPage"
import { AccesosPage } from "@/features/accesos/AccesosPage"
import { ConfiguracionPage } from "@/features/configuracion/ConfiguracionPage"

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/danzas" element={<DanzasListPage />} />
          <Route path="/danzas/:danzaID" element={
              <React.Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}>
                <DanzaDetailPage />
              </React.Suspense>
            } />
          <Route path="/categorias" element={<CategoriasPage />} />
          <Route path="/usuarios" element={<UsuariosPage />} />
          <Route path="/perfiles" element={<PerfilesPage />} />
          <Route path="/accesos" element={<AccesosPage />} />
          <Route path="/configuracion" element={<ConfiguracionPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
