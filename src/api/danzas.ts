import { api } from "./client"
import type { Categoria, Danza, Distrito, Multimedia, Ubicacion } from "./types"

// ---------------------------------------------------------------------------
// Categoria
// ---------------------------------------------------------------------------
export async function listCategorias(): Promise<Categoria[]> {
  const { data } = await api.get<Categoria[]>("/api/Categoria/Listar")
  return data
}

export async function saveCategoria(categoria: Categoria): Promise<void> {
  await api.post("/api/Categoria/Grabar", categoria)
}

export async function deleteCategoria(categoriaID: string): Promise<void> {
  await api.get(`/api/Categoria/Eliminar/${encodeURIComponent(categoriaID)}`)
}

// ---------------------------------------------------------------------------
// Distrito
// ---------------------------------------------------------------------------
export async function listDistritos(): Promise<Distrito[]> {
  const { data } = await api.get<Distrito[]>("/api/Distrito/Listar")
  return data
}

// ---------------------------------------------------------------------------
// Danza
// ---------------------------------------------------------------------------
export async function listDanzas(): Promise<Danza[]> {
  const { data } = await api.get<Danza[]>("/api/Danza/Listar")
  return data
}

export async function getDanza(danzaID: string): Promise<Danza> {
  const { data } = await api.get<Danza>(`/api/Danza/Recuperar/${encodeURIComponent(danzaID)}`)
  return data
}

export async function saveDanza(danza: Danza): Promise<void> {
  // DanzaDao.Grabar no envia DateNew/DateEdit a SP_Danza_Guardar (los calcula
  // con GETDATE()); si un formulario de "danza nueva" manda dateNew:"" el
  // binder de .NET falla al convertirlo a DateTime y el POST entero es
  // rechazado con 400 (mismo problema que en ConfiguracionesSistema).
  const { dateNew: _dateNew, dateEdit: _dateEdit, ...payload } = danza
  // CDanza.UserNew/UserEdit son "String" no-nullable en C# (no "string?"):
  // ASP.NET Core los trata como implicitamente requeridos, y mandar null
  // (en vez de omitirlos o mandar "") tambien es rechazado con 400.
  await api.post("/api/Danza/Grabar", {
    ...payload,
    userNew: payload.userNew ?? "",
    userEdit: payload.userEdit ?? "",
  })
}

export async function deleteDanza(danzaID: string): Promise<void> {
  await api.get(`/api/Danza/Eliminar/${encodeURIComponent(danzaID)}`)
}

// Requiere estar logueado (el backend lo protege con [Authorize]) y que la
// danza este en Estado='A'. Publica el contenido hacia DanzasCuscoApi, que
// es lo que finalmente ve la app Flutter.
export async function sincronizarDanza(danzaID: string): Promise<{ message: string }> {
  const { data } = await api.post(`/api/Danza/Sincronizar/${encodeURIComponent(danzaID)}`)
  return data
}

// ---------------------------------------------------------------------------
// Ubicacion
// ---------------------------------------------------------------------------
export async function listUbicaciones(): Promise<Ubicacion[]> {
  const { data } = await api.get<Ubicacion[]>("/api/Ubicacion/Listar")
  return data
}

export async function saveUbicacion(ubicacion: Ubicacion): Promise<void> {
  await api.post("/api/Ubicacion/Grabar", ubicacion)
}

export async function deleteUbicacion(ubicacionID: string): Promise<void> {
  await api.get(`/api/Ubicacion/Eliminar/${encodeURIComponent(ubicacionID)}`)
}

// ---------------------------------------------------------------------------
// Multimedia
// ---------------------------------------------------------------------------
export async function listMultimedia(): Promise<Multimedia[]> {
  const { data } = await api.get<Multimedia[]>("/api/Multimedia/Listar")
  return data
}

export async function saveMultimedia(multimedia: Multimedia): Promise<void> {
  // Sin archivo nuevo NO se envian archivoDanza/archivoContentType: el SP
  // (COALESCE) conserva el binario guardado y solo se actualizan los datos.
  const { archivoDanza, archivoContentType, ...datos } = multimedia
  const payload = archivoDanza ? { ...datos, archivoDanza, archivoContentType } : datos
  await api.post("/api/Multimedia/Grabar", payload)
}

export async function deleteMultimedia(multimediaID: number): Promise<void> {
  await api.get(`/api/Multimedia/Eliminar/${multimediaID}`)
}

// MultimediaID NO es autoincremental en la base (ver sql/00_create_tables.sql):
// el formulario tiene que proponer uno libre. Se usa max(existentes)+1 como
// heuristica simple -- suficiente para el volumen de archivos por danza.
export function nextMultimediaId(existing: Multimedia[]): number {
  return existing.reduce((max, m) => Math.max(max, m.multimediaID), 0) + 1
}
