import { clientApi } from "./clientApi";
import type { ProfilCompte } from "@/types";

export async function obtenirMonCompte(): Promise<ProfilCompte> {
  const { data } = await clientApi.get<ProfilCompte>("/api/v1/compte/moi");
  return data;
}

export async function modifierMonCompte(donnees: Partial<ProfilCompte>): Promise<ProfilCompte> {
  const { data } = await clientApi.put<ProfilCompte>("/api/v1/compte/moi", donnees);
  return data;
}

export async function televerserPhotoCompte(fichier: File): Promise<{ photo_url?: string; logo_url?: string }> {
  const formulaire = new FormData();
  formulaire.append("fichier", fichier);
  const { data } = await clientApi.post<{ photo_url?: string; logo_url?: string }>(
    "/api/v1/compte/moi/photo",
    formulaire,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return data;
}

export async function modifierMotDePasse(ancienMotDePasse: string, nouveauMotDePasse: string): Promise<void> {
  await clientApi.put("/api/v1/compte/moi/mot-de-passe", {
    ancien_mot_de_passe: ancienMotDePasse,
    nouveau_mot_de_passe: nouveauMotDePasse
  });
}
