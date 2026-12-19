import axios from "axios"

const TOKEN_KEY = "danzas_admin_token"

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export const API_BASE_URL = import.meta.env.VITE_API_URL as string

export const api = axios.create({
  baseURL: API_BASE_URL,
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// El login expira la sesion (ver AuthContext); si el backend responde 401
// en cualquier otra llamada, la sesion ya no es valida -- se limpia el
// token y se manda a /login en el siguiente render de ProtectedRoute.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      setToken(null)
    }
    return Promise.reject(error)
  }
)

// El backend .NET devuelve errores de validacion/negocio como
// { message: "..." } (BadRequest) o el ProblemDetails estandar de
// ASP.NET Core ({ title, errors }). Este helper normaliza ambos a un
// string legible para mostrar en un toast.
export function extractErrorMessage(error: unknown, fallback = "Ocurrio un error"): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data
    if (typeof data === "string") return data
    if (data?.message) return data.message as string
    // El backend responde los 400 como JsonResult serializado: { value: { message } }
    if (data?.value?.message) return data.value.message as string
    if (data?.title) {
      const errors = data.errors as Record<string, string[]> | undefined
      if (errors) {
        const first = Object.values(errors)[0]?.[0]
        if (first) return first
      }
      return data.title as string
    }
    if (error.message) return error.message
  }
  return fallback
}
