import { clientApi } from "@/services/clientApi";
import type { Commande, Portefeuille } from "@/types";

export async function listerAttente(dateService: string): Promise<Commande[]> {
  const { data } = await clientApi.get<Commande[]>("/cantine/liste-attente", {
    params: { date_service: dateService }
  });
  return data;
}

export async function verifierTicket(codeTicket: string): Promise<Commande> {
  const { data } = await clientApi.get<Commande>(
    `/cantine/ticket/${encodeURIComponent(codeTicket)}`
  );
  return data;
}

export async function validerTicket(codeTicket: string): Promise<Commande> {
  const { data } = await clientApi.post<Commande>(
    `/cantine/valider-ticket/${encodeURIComponent(codeTicket)}`
  );
  return data;
}

export async function obtenirSolde(): Promise<Portefeuille> {
  const { data } = await clientApi.get<Portefeuille>("/cantine/solde");
  return data;
}
