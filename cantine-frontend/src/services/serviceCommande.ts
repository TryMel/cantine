import { clientApi } from "./clientApi";
import type { Commande, SyntheseCantine, TypeCommande } from "@/types";

const CLE_TICKETS = "cantine-tickets";

export interface OptionsCommande {
  est_cadeau?: boolean;
  alias_destinataire?: string;
  destinataire_nom?: string;
  destinataire_contact?: string;
  message_cadeau?: string;
  utiliser_bonus?: boolean;
}

export async function creerCommande(
  typeCommande: TypeCommande,
  articles: { plat_id: number; quantite: number }[],
  options: OptionsCommande = {}
): Promise<Commande> {
  const { data } = await clientApi.post<Commande>("/api/v1/commandes/", {
    type_commande: typeCommande,
    operateur: "SIMULATION",
    articles,
    ...options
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
  if (typeof window !== "undefined") {
    localStorage.setItem(CLE_TICKETS, JSON.stringify(tickets));
  }
}

export async function listerFileAttente(filtres?: {
  type_commande?: TypeCommande;
  date_service?: string;
}): Promise<Commande[]> {
  const { data } = await clientApi.get<Commande[]>("/api/v1/cantine/liste-attente", {
    params: filtres
  });
  return data;
}

export async function obtenirSyntheseCantine(): Promise<SyntheseCantine> {
  const { data } = await clientApi.get<SyntheseCantine>("/api/v1/cantine/synthese");
  return data;
}

export async function listerHistoriqueValidations(): Promise<Commande[]> {
  const { data } = await clientApi.get<Commande[]>("/api/v1/cantine/historique-validations");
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
