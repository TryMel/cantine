import { clientApi } from "./clientApi";
import type { Categorie, Plat } from "@/types";

export async function listerPlats(dateService: string): Promise<Plat[]> {
  const { data } = await clientApi.get<Plat[]>("/api/v1/plats/", {
    params: { date_service: dateService }
  });
  return data;
}

export async function listerMesPlats(): Promise<Plat[]> {
  const { data } = await clientApi.get<Plat[]>("/api/v1/plats/mes-plats");
  return data;
}

export async function listerCategories(): Promise<Categorie[]> {
  const { data } = await clientApi.get<Categorie[]>("/api/v1/plats/categories");
  return data;
}

export async function creerPlat(donnees: {
  categorie_id: number;
  nom: string;
  description: string;
  prix: number;
  reduction_pourcent?: number;
  date_service: string;
  quantite_totale: number;
  max_par_personne: number;
  url_image?: string;
}): Promise<Plat> {
  const { data } = await clientApi.post<Plat>("/api/v1/plats/", donnees);
  return data;
}

export async function modifierPlat(
  platId: number,
  changements: {
    nom?: string;
    description?: string | null;
    prix?: number;
    reduction_pourcent?: number;
    quantite_totale?: number;
    quantite_restante?: number;
    max_par_personne?: number;
    est_disponible?: boolean;
    url_image?: string;
  }
): Promise<Plat> {
  const { data } = await clientApi.patch<Plat>(`/api/v1/plats/${platId}`, changements);
  return data;
}

export async function desactiverPlat(platId: number): Promise<void> {
  await clientApi.delete(`/api/v1/plats/${platId}`);
}

export async function televerserImage(fichier: File): Promise<string> {
  const formulaire = new FormData();
  formulaire.append("fichier", fichier);
  const { data } = await clientApi.post<{ url_image: string }>("/api/v1/plats/image", formulaire, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return data.url_image;
}
