import { clientApi } from "./clientApi";
import type { ConfigPublique, EtablissementPublic } from "@/types";

export async function obtenirConfigPublique(): Promise<ConfigPublique> {
  const { data } = await clientApi.get<ConfigPublique>("/api/v1/public/config");
  return data;
}

export async function listerEtablissementsPublics(): Promise<EtablissementPublic[]> {
  const { data } = await clientApi.get<EtablissementPublic[]>("/api/v1/public/etablissements");
  return data;
}
