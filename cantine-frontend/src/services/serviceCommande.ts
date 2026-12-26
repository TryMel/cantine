import { clientApi } from "./clientApi";
import type { Commande, TypeCommande } from "@/types";

const CLE_TICKETS = "cantine-tickets";

export async function creerCommande(
  typeCommande: TypeCommande,
  articles: { plat_id: number; quantite: number }[]
): Promise<Commande> {
  const { data } = await clientApi.post<Commande>("/api/v1/commandes/", {
    type_commande: typeCommande,
    operateur: "SIMULATION",
    articles
  });
  memoriserTickets([data]);
  return data;
}

export async function listerMesTickets(): Promise<Commande[]> {
  try {
    const { data } = await clientApi.get<Commande[]>("/api/v1/commandes/mes-tickets");
    memoriserTickets(data);
    return data;
  } catch (erreur) {
    const enCache = localStorage.getItem(CLE_TICKETS);
    if (enCache) return JSON.parse(enCache) as Commande[];
    throw erreur;
  }
}

function memoriserTickets(tickets: Commande[]): void {
  localStorage.setItem(CLE_TICKETS, JSON.stringify(tickets));
}

export async function listerFileAttente(): Promise<Commande[]> {
  const { data } = await clientApi.get<Commande[]>("/api/v1/cantine/liste-attente");
  return data;
}

export async function obtenirTicket(code: string): Promise<Commande> {
  const { data } = await clientApi.get<Commande>(`/api/v1/cantine/ticket/${encodeURIComponent(code)}`);
  return data;
}

export async function validerTicket(code: string): Promise<Commande> {
  const { data } = await clientApi.post<Commande>(
    `/api/v1/cantine/valider-ticket/${encodeURIComponent(code)}`
  );
  return data;
}
