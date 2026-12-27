import { clientApi } from "@/services/clientApi";
import type {
  ArticlePanier,
  PaiementInitialisation,
  PaiementStatut,
  TypeCommande
} from "@/types";

export async function initierPaiement(
  typeCommande: TypeCommande,
  articles: ArticlePanier[]
): Promise<PaiementInitialisation> {
  const { data } = await clientApi.post<PaiementInitialisation>(
    "/paiements/initier",
    {
      type_commande: typeCommande,
      articles: articles.map(({ plat_id, quantite }) => ({ plat_id, quantite })),
      operateur: "DJAMO"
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
