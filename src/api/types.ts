// Formas verificadas contra la API real (Realidad-Aumentada-WebAPI / Danzas_RA_GE.WebApi)
// corriendo en local -- no adivinadas. El casing exacto (camelCase, con
// abreviaturas como "cod_Acceso" o "des_Perfil" que .NET no term ina de
// "camelizar" del todo) viene de probar cada endpoint con curl.

export type EstadoAI = "A" | "I"

// ---------------------------------------------------------------------------
// Danzas
// ---------------------------------------------------------------------------
export interface Categoria {
  categoriaID: string
  nombre: string
  descripcion: string | null
}

export interface Distrito {
  distritoID: number
  provinciaID: number
  nombre: string
}

export interface Danza {
  danzaID: string
  nombre: string
  descripcion: string | null
  historia: string | null
  categoriaID: string
  nombreAlternativo: string | null
  vestimenta: string | null
  distritoID: number | null
  resolucion: string | null
  estado: EstadoAI
  userNew: string | null
  dateNew: string
  userEdit: string | null
  dateEdit: string | null
  fechaUltimaSincronizacion: string | null
  sincronizadoOk: boolean | null
}

export interface Ubicacion {
  ubicacionID: string
  danzaID: string
  latitud: number
  longitud: number
  direccion: string | null
}

// Valores usados por la app Flutter / la sincronizacion hacia DanzasCuscoApi.
export const MULTIMEDIA_TIPOS = [
  "ImagenCarrusel",
  "Modelo3D",
  "AudioQuechua",
  "Musica",
] as const
export type MultimediaTipo = (typeof MULTIMEDIA_TIPOS)[number]

export interface Multimedia {
  multimediaID: number
  danzaID: string
  tipo: string
  url: string
  binArchivoDanza: boolean
  descripcion: string | null
  orden: number
  // Solo se llenan al elegir un archivo nuevo en el input de subida; el
  // backend nunca los devuelve en Listar/Recuperar (se sirven aparte via
  // GET /api/Multimedia/Archivo/{id} para no inflar esas respuestas).
  archivoDanza?: string
  archivoContentType?: string | null
}

// ---------------------------------------------------------------------------
// Seguridad
// ---------------------------------------------------------------------------
export interface Perfil {
  idPerfil: number
  des_Perfil: string
  estado: EstadoAI
}

export interface Usuario {
  codUsuario: string
  nombre_Usuario: string
  flagActDir: boolean
  passwd: string | null
  estado: EstadoAI
  idPerfil: number
  userNew: string | null
  dateNew: string
  userEdit: string | null
  dateEdit: string | null
  mail: string | null
}

export interface Acceso {
  cod_Acceso: string
  nombre_Acceso: string
  descripcion: string | null
  comando: string | null
  nivel: number
  estado: EstadoAI
  cod_Sistema: string | null
  icono: string | null
}

// Fila que devuelve GET /api/Acceso/BuscarAcceso/{idPerfil}/{cod_Sistema}:
// todos los Acceso, cada uno anotado con si el perfil dado lo tiene asignado.
export interface AccesoMenuP extends Acceso {
  idPerfil: number // 1 = asignado a ese perfil, 0 = no asignado
}

export interface AccesoPerfil {
  cod_Acceso: string
  idPerfil: number
}

// ---------------------------------------------------------------------------
// Configuracion
// ---------------------------------------------------------------------------
export interface ConfiguracionSistema {
  id: number
  clave: string
  valor: string
  descripcion: string | null
  fechaCreacion: string
  fechaModificacion: string
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  id: string
  username: string
  idPerson: string
  idPerfil: number
  jwtToken: string
  refreshToken: string
  flagFirstLogin: boolean
  listMenu: Acceso[]
}
