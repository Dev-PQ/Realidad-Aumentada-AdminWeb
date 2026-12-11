import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "@/auth/AuthContext"
import { hasRouteAccess } from "@/lib/menu"

// Rutas protegidas (requieren sesion) que no dependen de los accesos del
// perfil: "/" solo reenvia al primer destino real (ver App.tsx) y
// "/configuracion" es accesible para cualquier usuario logueado.
const ROUTE_ACCESS_EXEMPT = ["/", "/configuracion"]

export function ProtectedRoute() {
  const { isAuthenticated, session, loading } = useAuth()
  const location = useLocation()

  if (loading) return null

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  const exempt = ROUTE_ACCESS_EXEMPT.includes(location.pathname)
  if (!exempt && !hasRouteAccess(location.pathname, session?.listMenu)) {
    return <Navigate to="/configuracion" replace />
  }

  return <Outlet />
}
