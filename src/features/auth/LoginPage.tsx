import * as React from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { AlertCircle, Eye, EyeOff, Lock, Music4, User } from "lucide-react"

import { useAuth } from "@/auth/AuthContext"
import { extractErrorMessage } from "@/api/client"

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [username, setUsername] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPwd, setShowPwd] = React.useState(false)
  const [remember, setRemember] = React.useState(false)
  const [error, setError] = React.useState("")
  const [loading, setLoading] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await login(username, password)
      const from = (location.state as { from?: Location })?.from?.pathname ?? "/"
      navigate(from, { replace: true })
    } catch (err) {
      setError(extractErrorMessage(err, "Usuario o contraseña incorrectos"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="flex min-h-svh items-center justify-center p-6"
      style={{ background: "linear-gradient(145deg, #060d1e 0%, #0a1530 50%, #0d1c3a 100%)" }}
    >
      <div
        className="flex w-full overflow-hidden"
        style={{
          maxWidth: "980px",
          minHeight: "580px",
          borderRadius: "28px",
          boxShadow: "0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.06)",
        }}
      >
        {/* Panel izquierdo -- formulario */}
        <div className="relative z-10 flex w-full shrink-0 flex-col justify-center bg-white px-6 py-10 sm:w-[360px] sm:px-10">
          {/* Logo */}
          <div className="mb-7 flex flex-col items-center">
            <div
              className="mb-4 flex size-16 items-center justify-center rounded-2xl"
              style={{ background: "#eef4ff", border: "1.5px solid #c7d9f8" }}
            >
              <Music4 size={28} style={{ color: "#1d4ed8" }} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-widest" style={{ color: "#1e3a8a" }}>
                DANZAS DEL CUSCO
              </span>
              <span
                className="rounded-full px-2 py-0.5 text-[9px] font-bold tracking-widest"
                style={{ color: "#3b82f6", background: "#eff6ff", border: "1px solid #bfdbfe" }}
              >
                ADMIN
              </span>
            </div>
          </div>

          {error && (
            <div className="fade-in mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {/* Usuario */}
            <div className="relative">
              <User
                size={14}
                className="absolute left-4 top-1/2 -translate-y-1/2"
                style={{ color: "#cbd5e1" }}
              />
              <input
                id="username"
                type="text"
                autoComplete="username"
                autoFocus
                required
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value)
                  setError("")
                }}
                placeholder="USUARIO"
                className="w-full rounded-full py-4 pl-11 pr-4 text-sm outline-none transition-all placeholder:tracking-widest placeholder:text-gray-300"
                style={{
                  background: "#f8fafc",
                  border: "1.5px solid #e2e8f0",
                  color: "#475569",
                  letterSpacing: "0.1em",
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "#93c5fd"
                  e.target.style.boxShadow = "0 0 0 3px rgba(147,197,253,0.25)"
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "#e2e8f0"
                  e.target.style.boxShadow = "none"
                }}
              />
            </div>

            {/* Contraseña */}
            <div className="relative">
              <Lock
                size={14}
                className="absolute left-4 top-1/2 -translate-y-1/2"
                style={{ color: "#cbd5e1" }}
              />
              <input
                id="password"
                type={showPwd ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError("")
                }}
                placeholder="••••••••"
                className="w-full rounded-full py-4 pl-11 pr-11 text-sm outline-none transition-all placeholder:text-gray-300"
                style={{ background: "#f8fafc", border: "1.5px solid #e2e8f0", color: "#475569" }}
                onFocus={(e) => {
                  e.target.style.borderColor = "#93c5fd"
                  e.target.style.boxShadow = "0 0 0 3px rgba(147,197,253,0.25)"
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "#e2e8f0"
                  e.target.style.boxShadow = "none"
                }}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 transition-colors"
                style={{ color: "#cbd5e1" }}
              >
                {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>

            {/* Boton login */}
            <button
              type="submit"
              disabled={loading || !username || !password}
              className="login-btn w-full rounded-full py-3 text-sm font-bold uppercase tracking-[0.18em] text-white transition-all focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 100%)" }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="size-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8H4z"
                    />
                  </svg>
                  Verificando…
                </span>
              ) : (
                "Ingresar"
              )}
            </button>

            <div className="flex items-center justify-between pt-0.5">
              <label className="flex cursor-pointer select-none items-center gap-2">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="size-3.5 cursor-pointer rounded"
                  style={{ accentColor: "#1d4ed8" }}
                />
                <span className="text-xs" style={{ color: "#94a3b8" }}>
                  Recordarme
                </span>
              </label>
              <button
                type="button"
                className="text-xs transition-colors hover:text-blue-600"
                style={{ color: "#94a3b8" }}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          </form>

          <p className="mt-4 text-center text-[10px]" style={{ color: "#cbd5e1" }}>
            © {new Date().getFullYear()} Danzas del Cusco — Panel administrativo
          </p>
        </div>

        {/* Panel derecho -- blobs animados + branding */}
        <div className="relative hidden flex-1 overflow-hidden lg:flex" style={{ background: "#0c1a3d" }}>
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="blob-warm absolute"
              style={{
                width: "700px",
                height: "600px",
                left: "0%",
                top: "10%",
                borderRadius: "30% 70% 60% 40% / 50% 40% 60% 50%",
                background:
                  "radial-gradient(ellipse, rgba(235,210,145,0.72) 0%, rgba(215,175,85,0.38) 42%, transparent 68%)",
                filter: "blur(48px)",
              }}
            />
            <div
              className="blob-blue absolute"
              style={{
                width: "450px",
                height: "450px",
                right: "5%",
                top: "5%",
                borderRadius: "60% 40% 30% 70% / 60% 30% 70% 40%",
                background:
                  "radial-gradient(ellipse, rgba(96,165,250,0.45) 0%, rgba(59,130,246,0.2) 50%, transparent 70%)",
                filter: "blur(42px)",
              }}
            />
            <div
              className="blob-indigo absolute"
              style={{
                width: "380px",
                height: "320px",
                left: "38%",
                bottom: "0%",
                borderRadius: "50% 50% 30% 70% / 50% 70% 30% 50%",
                background: "radial-gradient(ellipse, rgba(99,102,241,0.35) 0%, transparent 65%)",
                filter: "blur(38px)",
              }}
            />
          </div>

          <div className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between px-10 pt-8">
            <div className="flex items-center gap-2">
              <Music4 size={15} style={{ color: "rgba(255,255,255,0.55)" }} />
              <span
                className="text-sm font-semibold tracking-widest"
                style={{ color: "rgba(255,255,255,0.6)" }}
              >
                DANZAS DEL CUSCO
              </span>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center">
            <p
              className="mb-2 text-xs font-semibold uppercase tracking-[0.3em]"
              style={{ color: "rgba(255,255,255,0.35)" }}
            >
              Sistema de
            </p>
            <h3
              className="text-center text-2xl font-black uppercase tracking-widest"
              style={{ color: "rgba(255,255,255,0.75)", letterSpacing: "0.15em" }}
            >
              Realidad Aumentada de Danzas del Cusco
            </h3>
            <div className="mt-3 h-0.5 w-12 rounded-full" style={{ background: "rgba(255,255,255,0.2)" }} />
          </div>

          <div className="pointer-events-none absolute bottom-10 left-10 right-10 z-10">
            <p className="max-w-xs text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.38)" }}>
              Panel administrativo de danzas, categorías y multimedia del proyecto de Realidad
              Aumentada.
              <br />
              Gestiona el contenido que ven los usuarios de la app desde cualquier lugar.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
