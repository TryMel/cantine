import { clientApi } from "@/services/clientApi";
import type { Jetons, Utilisateur } from "@/types";

interface IdentifiantsEtudiant {
  matricule_etudiant: string;
  code_cantine: string;
  mot_de_passe: string;
}

interface DonneesInscriptionEtudiant extends IdentifiantsEtudiant {
  nom_complet: string;
}

export async function connecterEtudiant(
  identifiants: IdentifiantsEtudiant
): Promise<Jetons> {
  const { data } = await clientApi.post<Jetons>("/auth/connexion", identifiants);
  return data;
}

export async function connecterCantine(
  identifiant: string,
  motDePasse: string
): Promise<Jetons> {
  const valeur = identifiant.trim();
  const donnees = valeur.includes("@")
    ? { email: valeur.toLowerCase(), mot_de_passe: motDePasse }
    : { code_cantine: valeur.toUpperCase(), mot_de_passe: motDePasse };
  const { data } = await clientApi.post<Jetons>("/auth/connexion", donnees);
  return data;
}

export async function inscrireEtudiant(
  donnees: DonneesInscriptionEtudiant
): Promise<Utilisateur> {
  const { data } = await clientApi.post<Utilisateur>("/auth/inscription", donnees);
  return data;
}
