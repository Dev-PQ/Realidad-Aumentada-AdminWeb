import { api } from "./client"
import type { ConfiguracionSistema } from "./types"

// id=0, Clave/Valor/Descripcion="*" -- convencion de "sin filtro" usada por
// SP_ConfiguracionesSistema_Listar (ver sql/04_stored_procedures_configuracion.sql).
export async function listConfiguraciones(): Promise<ConfiguracionSistema[]> {
  const { data } = await api.get<ConfiguracionSistema[]>(
    "/api/configuracionesSistema/Listar/0/*/*/*"
  )
  return data
}

export async function saveConfiguracion(config: ConfiguracionSistema): Promise<void> {
  // SP_ConfiguracionesSistema_Guardar no recibe fechaCreacion/fechaModificacion
  // (las calcula con GETDATE()) -- si se envian como "" el binder de .NET
  // falla al convertirlas a DateTime y el request entero se rechaza con 400.
  const { fechaCreacion: _fechaCreacion, fechaModificacion: _fechaModificacion, ...payload } =
    config
  await api.post("/api/configuracionesSistema/Grabar", payload)
}

export async function lastConfiguracionId(): Promise<number> {
  const { data } = await api.get<number>("/api/configuracionesSistema/UltimoID")
  return data
}

export async function deleteConfiguracion(id: number): Promise<void> {
  await api.get(`/api/configuracionesSistema/Eliminar/${id}`)
}
