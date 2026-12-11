import md5 from "blueimp-md5"

import { api } from "./client"
import type { LoginRequest, LoginResponse } from "./types"

// AuthenticateRequest en el backend tiene varios campos "string" (no
// nullable) heredados de un sistema distinto (ClientId, MobileId,
// TypeOpId, etc.) que ASP.NET Core exige por las reference types no
// anulables -- no los usa ninguna logica real de este proyecto, pero si
// se omiten el login responde 400. Se rellenan aqui con "" para que el
// resto de la app solo tenga que pensar en username/password.
export async function login({ username, password }: LoginRequest): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>("/Authentication/Login", {
    username,
    password: md5(password),
    appType: "WEB",
    clientId: "",
    clienteName: "",
    typeOpId: "",
    typeOpName: "",
    warehouseId: "",
    warehouseName: "",
    mobileId: "",
    tokenGoogle: "",
    flagDobleFactor: "NO",
    versionMobile: "",
  })
  return data
}

export async function refreshToken(refreshToken: string): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>("/Authentication/Refresh_Token", {
    refreshToken,
  })
  return data
}
