import { api } from "./client"
import type { Acceso, AccesoMenuP, AccesoPerfil, Perfil, Usuario } from "./types"

// Los endpoints "Listar" de este modulo reciben los filtros como segmentos
// de ruta (no query string) y usan "*" como sentinela de "sin filtro" -- asi
// esta hardcodeado en los DAO/SP del backend (ver
// sql/03_stored_procedures_seguridad.sql). Usuario ademas usa "todo" (no
// "*") como sentinela para el filtro de IDPerfil especificamente.
const ANY = "*"

// ---------------------------------------------------------------------------
// Perfil
// ---------------------------------------------------------------------------
export async function listPerfiles(): Promise<Perfil[]> {
  const { data } = await api.get<Perfil[]>(`/api/Perfil/Listar/${ANY}/${ANY}/${ANY}`)
  return data
}

export async function getPerfil(idPerfil: number): Promise<Perfil> {
  const { data } = await api.get<Perfil>(`/api/Perfil/Recuperar/${idPerfil}`)
  return data
}

// idPerfil = 0 -> el backend inserta y asigna el IDENTITY; hay que leer el
// ID real despues con /LastIdentityValue (no lo devuelve Grabar).
export async function savePerfil(perfil: Perfil): Promise<void> {
  await api.post("/api/Perfil/Grabar", perfil)
}

export async function lastPerfilId(): Promise<number> {
  const { data } = await api.get<number>("/api/Perfil/LastIdentityValue")
  return data
}

export async function deletePerfil(idPerfil: number): Promise<void> {
  await api.get(`/api/Perfil/Eliminar/${idPerfil}`)
}

// ---------------------------------------------------------------------------
// Usuario
// ---------------------------------------------------------------------------
export async function listUsuarios(): Promise<Usuario[]> {
  const { data } = await api.get<Usuario[]>(`/api/Usuario/Listar/${ANY}/${ANY}/todo`)
  return data
}

export async function getUsuario(codUsuario: string): Promise<Usuario> {
  const { data } = await api.get<Usuario>(
    `/api/Usuario/Recuperar/${encodeURIComponent(codUsuario)}`
  )
  return data
}

export async function saveUsuario(usuario: Usuario): Promise<void> {
  // Mismo problema que en Danza/ConfiguracionesSistema: UsuarioDao.Grabar no
  // envia DateNew/DateEdit a TS_Usuario_I01 (los calcula con GETDATE()), y un
  // dateNew:"" en el body rompe el binding de .NET con 400.
  const { dateNew: _dateNew, dateEdit: _dateEdit, ...payload } = usuario
  // CUsuario.UserNew/UserEdit tampoco son nullable en C#: null es rechazado
  // como "campo requerido" igual que en CDanza.
  await api.post("/api/Usuario/Grabar", {
    ...payload,
    userNew: payload.userNew ?? "",
    userEdit: payload.userEdit ?? "",
  })
}

export async function deleteUsuario(codUsuario: string): Promise<void> {
  await api.get(`/api/Usuario/Eliminar/${encodeURIComponent(codUsuario)}`)
}

// ---------------------------------------------------------------------------
// Acceso
// ---------------------------------------------------------------------------
export async function listAccesos(): Promise<Acceso[]> {
  const { data } = await api.get<Acceso[]>(`/api/Acceso/Listar/${ANY}/${ANY}/${ANY}`)
  return data
}

export async function saveAcceso(acceso: Acceso): Promise<void> {
  await api.post("/api/Acceso/Grabar", acceso)
}

export async function deleteAcceso(codAcceso: string): Promise<void> {
  await api.get(`/api/Acceso/Eliminar/${encodeURIComponent(codAcceso)}`)
}

// Todos los Acceso, cada uno anotado con si el Perfil dado lo tiene
// asignado (idPerfil: 1/0). Es la vista que arma la pantalla de permisos
// (checkbox por acceso). El segundo segmento (Cod_Sistema) esta ignorado
// por la implementacion actual del controller, pero hay que mandar algo.
export async function buscarAccesoPorPerfil(idPerfil: number): Promise<AccesoMenuP[]> {
  const { data } = await api.get<AccesoMenuP[]>(`/api/Acceso/BuscarAcceso/${idPerfil}/${ANY}`)
  return data
}

// ---------------------------------------------------------------------------
// Acceso_Perfil (asignacion de permisos)
// ---------------------------------------------------------------------------
export async function listAccesoPerfil(): Promise<AccesoPerfil[]> {
  const { data } = await api.get<AccesoPerfil[]>("/api/Acceso_Perfil/Listar")
  return data
}

export async function asignarAcceso(codAcceso: string, idPerfil: number): Promise<void> {
  await api.post("/api/Acceso_Perfil/Grabar", { cod_Acceso: codAcceso, idPerfil })
}

export async function quitarAcceso(codAcceso: string, idPerfil: number): Promise<void> {
  await api.get(`/api/Acceso_Perfil/Eliminar/${encodeURIComponent(codAcceso)}/${idPerfil}`)
}
