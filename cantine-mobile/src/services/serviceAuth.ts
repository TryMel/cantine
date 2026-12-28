import AsyncStorage from "@react-native-async-storage/async-storage";

import { clientApi } from "@/services/clientApi";
import type { Jetons, Utilisateur } from "@/types";

interface IdentifiantsEtudiant {
  matricule_etudiant: string;
}

export interface DonneesInscriptionEtudiant {
  nom_complet: string;
  email?: string | null;
  telephone?: string | null;
  matricule_etudiant?: string;
  id_universite: number;
  id_campus?: number | null;
  code_parrainage_utilise?: string | null;
  mot_de_passe?: string;
}

export interface DonneesInscriptionCantine {
  id_universite: number;
  id_campus?: number | null;
  nom_cantine: string;
  code_cantine: string;
  nom_complet: string;
  telephone: string;
  email?: string | null;
  mot_de_passe?: string;
}

export interface EtablissementPublic {
  id: number;
  nom: string;
  code_cantine: string;
}

export interface UniversitePublic {
  id_universite: number;
  code_universite: string;
  sigle: string;
  nom_complet: string;
  ville: string | null;
  logo_url: string | null;
  heure_limite_reservation_j1: string | null;
  campus: CampusPublic[];
}

export interface CampusPublic {
  id_campus: number;
  nom_campus: string;
  adresse: string | null;
  est_actif: boolean;
}

export interface InfosParrainage {
  code_parrainage: string;
  bonus_parrainage: string;
  nb_filleuls: number;
  filleuls: { nom: string; cree_le: string }[];
}

export interface ProfilEtudiant {
  photo_profil_url: string | null;
  filiere: string | null;
  niveau: string | null;
  preferences_alimentaires: string | null;
  allergies: string | null;
  groupe_sanguin: string | null;
  alias_recuperation: string | null;
  theme_prefere: "CLAIR" | "SOMBRE" | "SYSTEME";
  notifications_actives: boolean;
}

export interface OptionsProfilEtudiant {
  niveaux: string[];
  filieres_par_niveau: Record<string, string[]>;
  preferences_alimentaires: string[];
  allergies: string[];
  groupes_sanguins: string[];
}

export interface ProfilCantine {
  nom_cantine: string;
  description_cantine: string | null;
  emplacement: string | null;
  horaires_service: string | null;
  telephone_reversement: string | null;
  notifications_commandes: boolean;
  logo_url: string | null;
}

export interface CompteMoi extends Utilisateur {
  id_universite?: number | null;
  id_campus?: number | null;
  code_universite?: string | null;
  sigle_universite?: string | null;
  profil_etudiant?: Partial<ProfilEtudiant> | null;
  profil_cantine?: Partial<ProfilCantine> | null;
}

export interface DonneesModificationCompteEtudiant {
  nom_complet: string;
  email: string;
  telephone: string | null;
  profil_etudiant: ProfilEtudiant;
}

export interface DonneesModificationCompteCantine {
  nom_complet: string;
  email: string;
  telephone: string | null;
  profil_cantine: ProfilCantine;
}

const CLE_CACHE_UNIVERSITES = "cantine-universites-actives-v1";

export async function connecterEtudiant(identifiants: IdentifiantsEtudiant): Promise<Jetons> {
  const { data } = await clientApi.post<Jetons>("/auth/connexion", identifiants);
  return data;
}

export async function connecterCantine(matriculeCantine: string): Promise<Jetons> {
  const { data } = await clientApi.post<Jetons>("/auth/connexion", {
    identifiant_unique: matriculeCantine.trim().toUpperCase()
  });
  return data;
}

export async function connecterAdmin(email: string, motDePasse: string): Promise<Jetons> {
  const { data } = await clientApi.post<Jetons>("/auth/connexion", {
    email: email.trim().toLowerCase(),
    mot_de_passe: motDePasse
  });
  return data;
}

export async function inscrireEtudiant(donnees: DonneesInscriptionEtudiant): Promise<Utilisateur> {
  const { data } = await clientApi.post<Utilisateur>("/auth/inscription", donnees);
  return data;
}

export async function inscrireCantine(donnees: DonneesInscriptionCantine): Promise<Jetons> {
  const { data } = await clientApi.post<Jetons>("/auth/inscription-cantine", donnees);
  return data;
}

export async function obtenirProfil(): Promise<CompteMoi> {
  const { data } = await clientApi.get<CompteMoi>("/compte/moi");
  return data;
}

export async function modifierCompte(
  donnees: DonneesModificationCompteEtudiant | DonneesModificationCompteCantine
): Promise<CompteMoi> {
  const { data } = await clientApi.put<CompteMoi>("/compte/moi", donnees);
  return data;
}

export async function obtenirOptionsProfilEtudiant(): Promise<OptionsProfilEtudiant> {
  const { data } = await clientApi.get<OptionsProfilEtudiant>("/public/options-etudiant");
  return data;
}

export async function modifierAliasRecuperation(alias: string | null): Promise<CompteMoi> {
  const { data } = await clientApi.put<CompteMoi>("/compte/moi", {
    profil_etudiant: { alias_recuperation: alias }
  });
  return data;
}

export async function televerserPhotoProfil(uri: string): Promise<string> {
  const extension = uri.split(".").pop()?.toLowerCase() ?? "jpg";
  const typeMime = extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
  const formulaire = new FormData();
  formulaire.append("fichier", { uri, name: `profil.${extension}`, type: typeMime } as never);
  const { data } = await clientApi.post<{
    photo_url?: string;
    photo_profil_url?: string;
    logo_url?: string;
  }>(
    "/compte/moi/photo",
    formulaire
  );
  const url = data.photo_profil_url ?? data.photo_url ?? data.logo_url;
  if (!url) throw new Error("Le serveur n’a pas retourné l’adresse de la photo.");
  return url;
}

export async function listerEtablissements(): Promise<EtablissementPublic[]> {
  const { data } = await clientApi.get<EtablissementPublic[]>("/public/etablissements");
  return data;
}

export async function listerUniversites(): Promise<UniversitePublic[]> {
  const { data } = await clientApi.get<UniversitePublic[]>("/public/universites");
  await AsyncStorage.setItem(CLE_CACHE_UNIVERSITES, JSON.stringify(data));
  return data;
}

export async function lireUniversitesEnCache(): Promise<UniversitePublic[]> {
  const contenu = await AsyncStorage.getItem(CLE_CACHE_UNIVERSITES);
  if (!contenu) return [];
  const valeur: unknown = JSON.parse(contenu);
  if (!Array.isArray(valeur)) {
    throw new Error("Le cache des universités est invalide. Rechargez la liste.");
  }
  return valeur as UniversitePublic[];
}

export async function changerMotDePasse(
  ancienMotDePasse: string,
  nouveauMotDePasse: string
): Promise<void> {
  await clientApi.put("/compte/moi/mot-de-passe", {
    ancien_mot_de_passe: ancienMotDePasse,
    nouveau_mot_de_passe: nouveauMotDePasse
  });
}

export async function obtenirParrainage(): Promise<InfosParrainage> {
  const { data } = await clientApi.get<InfosParrainage>("/auth/parrainage");
  return data;
}
