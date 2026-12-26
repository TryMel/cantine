import { clientApi } from "./clientApi";
import type { RoleUtilisateur, TransactionPortefeuille, Utilisateur } from "@/types";

export async function listerUtilisateurs(role?: RoleUtilisateur): Promise<Utilisateur[]> {
  const { data } = await clientApi.get<Utilisateur[]>("/api/v1/admin/utilisateurs", {
    params: role ? { role } : {}
  });
  return data;
}

export async function creerCompteCantine(donnees: {
  nom_complet: string;
  email: string;
  mot_de_passe: string;
}): Promise<Utilisateur> {
  const { data } = await clientApi.post<Utilisateur>("/api/v1/admin/comptes-cantine", donnees);
  return data;
}

export async function changerActivation(id: number, estActif: boolean): Promise<Utilisateur> {
  const { data } = await clientApi.patch<Utilisateur>(
    `/api/v1/admin/utilisateurs/${id}/activation`,
    { est_actif: estActif }
  );
  return data;
}

export async function obtenirHeureLimite(): Promise<string> {
  const { data } = await clientApi.get<{ heure: string }>("/api/v1/admin/heure-limite");
  return data.heure;
}

export async function modifierHeureLimite(heure: string): Promise<void> {
  await clientApi.put("/api/v1/admin/heure-limite", { heure });
}

export async function obtenirEtatAchatsDirects(): Promise<boolean> {
  const { data } = await clientApi.get<{ actif: boolean }>("/api/v1/admin/achats-directs");
  return data.actif;
}

export async function modifierEtatAchatsDirects(actif: boolean): Promise<void> {
  await clientApi.put("/api/v1/admin/achats-directs", { actif });
}

export async function listerPaiements(): Promise<{
  id: number;
  montant: string;
  statut: string;
  operateur: string;
  reference_operateur: string;
}[]> {
  const { data } = await clientApi.get("/api/v1/admin/paiements");
  return data;
}

export async function enregistrerReversement(donnees: {
  personnel_id: number;
  montant: number;
  description: string;
}): Promise<TransactionPortefeuille> {
  const { data } = await clientApi.post<TransactionPortefeuille>("/api/v1/admin/reversements", donnees);
  return data;
}
