import * as React from "react"
import { login as loginRequest } from "@/api/auth"
import { getToken, setToken } from "@/api/client"
import type { Acceso, LoginResponse } from "@/api/types"

interface Session {
  username: string
  idPerfil: number
  listMenu: Acceso[]
}

interface AuthContextValue {
  session: Session | null
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  /** true mientras se restaura la sesion guardada al cargar la app */
  loading: boolean
  /** estado de UI del layout (Header/Sidebar) -- no se persiste */
  sidebarOpen: boolean
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>
  /** cod_Acceso del grupo nivel-0 expandido en el Sidebar */
  selectedMenuGroup: string | null
  setSelectedMenuGroup: React.Dispatch<React.SetStateAction<string | null>>
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

const SESSION_KEY = "danzas_admin_session"

function readStoredSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Session
  } catch {
    return null
  }
}

function storeSession(session: Session | null) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  else localStorage.removeItem(SESSION_KEY)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [sidebarOpen, setSidebarOpen] = React.useState(true)
  const [selectedMenuGroup, setSelectedMenuGroup] = React.useState<string | null>(null)

  React.useEffect(() => {
    // Si hay token + sesion guardados de una visita anterior, se restauran
    // sin volver a pedir credenciales. El interceptor de axios ya limpia
    // el token si el backend responde 401 en cualquier llamada posterior.
    if (getToken()) {
      setSession(readStoredSession())
    }
    setLoading(false)
  }, [])

  const login = React.useCallback(async (username: string, password: string) => {
    const res: LoginResponse = await loginRequest({ username, password })
    setToken(res.jwtToken)
    const next: Session = {
      username: res.username,
      idPerfil: res.idPerfil,
      listMenu: res.listMenu ?? [],
    }
    storeSession(next)
    setSession(next)
  }, [])

  const logout = React.useCallback(() => {
    setToken(null)
    storeSession(null)
    setSession(null)
    setSelectedMenuGroup(null)
  }, [])

  const value = React.useMemo(
    () => ({
      session,
      isAuthenticated: !!session,
      login,
      logout,
      loading,
      sidebarOpen,
      setSidebarOpen,
      selectedMenuGroup,
      setSelectedMenuGroup,
    }),
    [session, login, logout, loading, sidebarOpen, selectedMenuGroup]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = React.useContext(AuthContext)
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>")
  return ctx
}
