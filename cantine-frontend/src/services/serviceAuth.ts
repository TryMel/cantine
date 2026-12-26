import { clientApi } from "./clientApi";
import type { Jetons, Utilisateur } from "@/types";

export async function connecter(email: string, motDePasse: string): Promise<Jetons> {
  const { data } = await clientApi.post<Jetons>("/api/v1/auth/connexion", {
    email,
    mot_de_passe: motDePasse
  });
  return data;
}

export async function inscrire(donnees: {
  nom_complet: string;
  email: string;
  matricule_etudiant: string | null;
  mot_de_passe: string;
}): Promise<Utilisateur> {
  const { data } = await clientApi.post<Utilisateur>("/api/v1/auth/inscription", donnees);
  return data;
}

export async function obtenirProfil(): Promise<Utilisateur> {
  const { data } = await clientApi.get<Utilisateur>("/api/v1/auth/profil");
  return data;
}
