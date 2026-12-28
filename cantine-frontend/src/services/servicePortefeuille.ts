import { clientApi } from "./clientApi";
import type { SoldeCantine, TransactionPortefeuille } from "@/types";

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

export async function obtenirSolde(): Promise<SoldeCantine> {
  const { data } = await clientApi.get<SoldeCantine>("/api/v1/cantine/solde");
  return data;
}

export async function listerTransactions(): Promise<TransactionPortefeuille[]> {
  const { data } = await clientApi.get<TransactionPortefeuille[]>("/api/v1/cantine/transactions");
  return data;
}

export async function listerDemandesReversement(): Promise<DemandeReversement[]> {
  const { data } = await clientApi.get<DemandeReversement[]>(
    "/api/v1/cantine/demandes-reversement"
  );
  return data;
}

export async function demanderReversement(montant: number): Promise<DemandeReversement> {
  const { data } = await clientApi.post<DemandeReversement>(
    "/api/v1/cantine/demandes-reversement",
    { montant }
  );
  return data;
}
