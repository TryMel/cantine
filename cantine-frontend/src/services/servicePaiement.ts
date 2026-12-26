import { clientApi } from "./clientApi";
import type { OptionsCommande } from "./serviceCommande";
import type { TypeCommande } from "@/types";

export interface PaiementInitialisation {
  url_paiement: string;
  reference: string;
  id_charge: string;
}

export interface StatutPaiement {
  statut: string;
  code_ticket: string | null;
  commande_id: number;
}

export async function initierPaiement(
  typeCommande: TypeCommande,
  articles: { plat_id: number; quantite: number }[],
  options: OptionsCommande = {}
): Promise<PaiementInitialisation> {
  const { data } = await clientApi.post<PaiementInitialisation>("/api/v1/paiements/initier", {
    type_commande: typeCommande,
    operateur: "DJAMO",
    articles,
    ...options
  });
  return data;
}

export async function verifierStatutPaiement(reference: string): Promise<StatutPaiement> {
  const { data } = await clientApi.get<StatutPaiement>(
    `/api/v1/paiements/statut/${encodeURIComponent(reference)}`
  );
  return data;
}
