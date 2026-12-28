import { clientApi } from "@/services/clientApi";
import type { Commande, Portefeuille, TransactionPortefeuille } from "@/types";

export interface DemandeReversement {
  id: number;
  utilisateur_id: number;
  montant: number;
  numero_reception: string;
  statut: "EN_ATTENTE" | "EFFECTUE" | "REFUSE";
  motif: string | null;
  cree_le: string;
  traitee_le: string | null;
}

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

export async function listerTransactionsCantine(): Promise<TransactionPortefeuille[]> {
  const { data } = await clientApi.get<TransactionPortefeuille[]>("/cantine/transactions");
  return data;
}

export async function listerDemandesReversement(): Promise<DemandeReversement[]> {
  const { data } = await clientApi.get<DemandeReversement[]>("/cantine/demandes-reversement");
  return data;
}

export async function demanderReversement(montant: number): Promise<DemandeReversement> {
  const { data } = await clientApi.post<DemandeReversement>("/cantine/demandes-reversement", {
    montant
  });
  return data;
}
