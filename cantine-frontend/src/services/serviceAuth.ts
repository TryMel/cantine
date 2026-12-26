import { clientApi } from "./clientApi";
import type { InfosParrainage, Jetons, Utilisateur } from "@/types";

export async function connecter(identifiants: {
  email?: string;
  code_cantine?: string;
  matricule_etudiant?: string;
  mot_de_passe: string;
}): Promise<Jetons> {
  const { data } = await clientApi.post<Jetons>("/api/v1/auth/connexion", identifiants);
  return data;
}

export async function televerserPhotoProfil(fichier: File): Promise<string> {
  const formulaire = new FormData();
  formulaire.append("fichier", fichier);
  const { data } = await clientApi.post<{ photo_url: string }>("/api/v1/auth/photo", formulaire, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return data.photo_url;
}

export async function inscrire(donnees: {
  nom_complet: string;
  email?: string | null;
  telephone?: string | null;
  photo_url?: string | null;
  matricule_etudiant?: string | null;
  code_cantine?: string | null;
  code_parrainage_utilise?: string | null;
  mot_de_passe: string;
}): Promise<Utilisateur> {
  const { data } = await clientApi.post<Utilisateur>("/api/v1/auth/inscription", donnees);
  return data;
}

export async function inscrireCantine(donnees: {
  nom_etablissement: string;
  code_cantine: string;
  nom_complet: string;
  telephone: string;
  email?: string | null;
  mot_de_passe: string;
}): Promise<Jetons> {
  const { data } = await clientApi.post<Jetons>("/api/v1/auth/inscription-cantine", donnees);
  return data;
}

export async function obtenirProfil(): Promise<Utilisateur> {
  const { data } = await clientApi.get<Utilisateur>("/api/v1/auth/profil");
  return data;
}

export async function obtenirParrainage(): Promise<InfosParrainage> {
  const { data } = await clientApi.get<InfosParrainage>("/api/v1/auth/parrainage");
  return data;
}
