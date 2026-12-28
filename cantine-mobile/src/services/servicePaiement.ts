import { clientApi } from "@/services/clientApi";
import type {
  ArticlePanier,
  PaiementInitialisation,
  PaiementStatut,
  TypeCommande
} from "@/types";

export interface PaiementEtudiant {
  id: number;
  commande_id: number;
  montant: number | string;
  statut: "EN_COURS" | "REUSSI" | "ECHOUE" | "REMBOURSE";
  paye_le: string | null;
  cree_le: string;
}

export async function listerPaiementsEtudiant(): Promise<PaiementEtudiant[]> {
  const { data } = await clientApi.get<PaiementEtudiant[]>("/paiements/mes-paiements");
  return data;
}

export async function initierPaiement(
  typeCommande: TypeCommande,
  articles: ArticlePanier[],
  aliasDestinataire?: string
): Promise<PaiementInitialisation> {
  const { data } = await clientApi.post<PaiementInitialisation>(
    "/paiements/initier",
    {
      type_commande: typeCommande,
      articles: articles.map(({ plat_id, quantite }) => ({ plat_id, quantite })),
      operateur: "DJAMO",
      est_cadeau: Boolean(aliasDestinataire),
      alias_destinataire: aliasDestinataire?.trim() || null
    }
  );
  return data;
}

export async function verifierStatutPaiement(
  reference: string
): Promise<PaiementStatut> {
  const { data } = await clientApi.get<PaiementStatut>(
    `/paiements/statut/${encodeURIComponent(reference)}`
  );
  return data;
}
