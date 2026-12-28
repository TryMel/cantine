import { clientApi } from "./clientApi";
import type { ConfigPublique, EtablissementPublic, Plat } from "@/types";

export async function obtenirConfigPublique(): Promise<ConfigPublique> {
  const { data } = await clientApi.get<ConfigPublique>("/api/v1/public/config");
  return data;
}

export async function listerEtablissementsPublics(): Promise<EtablissementPublic[]> {
  return listerUniversitesPubliques();
}

export async function listerUniversitesPubliques(): Promise<EtablissementPublic[]> {
  const { data } = await clientApi.get<EtablissementPublic[]>("/api/v1/public/universites");
  return data;
}

export async function obtenirMenuPublic(idUniversite?: number): Promise<Plat[]> {
  const { data } = await clientApi.get<Plat[]>("/api/v1/public/menu", {
    params: idUniversite ? { id_universite: idUniversite } : {}
  });
  return data;
}
