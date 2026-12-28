import { clientApi } from "@/services/clientApi";

export interface AnnoncePlateforme {
  id: number;
  titre: string;
  contenu: string;
  est_active: boolean;
  cree_le: string;
}

export async function listerAnnoncesPlateforme(): Promise<AnnoncePlateforme[]> {
  const { data } = await clientApi.get<AnnoncePlateforme[]>("/public/annonces");
  return data;
}
