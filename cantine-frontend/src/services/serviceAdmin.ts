import { clientApi } from "./clientApi";
import type {
  EntreeAudit,
  EtablissementAdmin,
  PaiementAdmin,
  ResumeAdmin,
  RoleUtilisateur,
  StatistiquesUniversite,
  TransactionPortefeuille,
  UniversiteAdmin,
  Utilisateur
} from "@/types";

export interface AnnoncePlateforme {
  id: number;
  titre: string;
  contenu: string;
  est_active: boolean;
  cree_le: string;
}

export async function listerAnnoncesAdmin(): Promise<AnnoncePlateforme[]> {
  const { data } = await clientApi.get<AnnoncePlateforme[]>("/api/v1/admin/annonces");
  return data;
}

export async function creerAnnoncePlateforme(donnees: {
  titre: string;
  contenu: string;
}): Promise<AnnoncePlateforme> {
  const { data } = await clientApi.post<AnnoncePlateforme>(
    "/api/v1/admin/annonces",
    donnees
  );
  return data;
}

export async function modifierStatutAnnonce(
  id: number,
  estActive: boolean
): Promise<AnnoncePlateforme> {
  const { data } = await clientApi.patch<AnnoncePlateforme>(
    `/api/v1/admin/annonces/${id}/statut`,
    { est_active: estActive }
  );
  return data;
}

export async function obtenirResumeAdmin(): Promise<ResumeAdmin> {
  const { data } = await clientApi.get<ResumeAdmin>("/api/v1/admin/resume");
  return data;
}

export async function listerUniversitesAdmin(filtres: {
  statut?: string;
  ville?: string;
  type_etablissement?: string;
  recherche?: string;
} = {}): Promise<UniversiteAdmin[]> {
  const { data } = await clientApi.get<UniversiteAdmin[]>("/api/v1/admin/universites", { params: filtres });
  return data;
}

export async function creerUniversite(donnees: Partial<UniversiteAdmin>): Promise<UniversiteAdmin> {
  const { data } = await clientApi.post<UniversiteAdmin>("/api/v1/admin/universites", donnees);
  return data;
}

export async function obtenirUniversite(id: number): Promise<UniversiteAdmin> {
  const { data } = await clientApi.get<UniversiteAdmin>(`/api/v1/admin/universites/${id}`);
  return data;
}

export async function modifierUniversite(id: number, donnees: Partial<UniversiteAdmin>): Promise<UniversiteAdmin> {
  const { data } = await clientApi.put<UniversiteAdmin>(`/api/v1/admin/universites/${id}`, donnees);
  return data;
}

export async function modifierStatutUniversite(id: number, statut: string): Promise<UniversiteAdmin> {
  const { data } = await clientApi.patch<UniversiteAdmin>(`/api/v1/admin/universites/${id}/statut`, { statut });
  return data;
}

export async function ajouterCampusUniversite(id: number, nomCampus: string, adresse?: string): Promise<UniversiteAdmin> {
  const { data } = await clientApi.post<UniversiteAdmin>(`/api/v1/admin/universites/${id}/campus`, {
    nom_campus: nomCampus,
    adresse
  });
  return data;
}

export async function obtenirStatistiquesUniversite(id: number): Promise<StatistiquesUniversite> {
  const { data } = await clientApi.get<StatistiquesUniversite>(`/api/v1/admin/universites/${id}/statistiques`);
  return data;
}

export async function listerEtablissementsAdmin(): Promise<EtablissementAdmin[]> {
  const { data } = await clientApi.get<EtablissementAdmin[]>("/api/v1/admin/etablissements");
  return data;
}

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

export async function listerPaiements(): Promise<PaiementAdmin[]> {
  const { data } = await clientApi.get<PaiementAdmin[]>("/api/v1/admin/paiements");
  return data;
}

export async function rembourserPaiement(idPaiement: number): Promise<{ statut: string; reference: string }> {
  const { data } = await clientApi.post<{ statut: string; reference: string }>(
    `/api/v1/admin/paiements/${idPaiement}/rembourser`
  );
  return data;
}

export async function telechargerExportPaiements(): Promise<void> {
  const reponse = await clientApi.get<Blob>("/api/v1/admin/export-paiements", {
    responseType: "blob"
  });
  const url = URL.createObjectURL(reponse.data);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = "paiements-cantine.csv";
  lien.click();
  URL.revokeObjectURL(url);
}

export async function enregistrerReversement(donnees: {
  personnel_id: number;
  montant: number;
  description: string;
}): Promise<TransactionPortefeuille> {
  const { data } = await clientApi.post<TransactionPortefeuille>("/api/v1/admin/reversements", donnees);
  return data;
}

export interface DemandeReversementAdmin {
  id: number;
  utilisateur_id: number;
  nom_cantine: string | null;
  nom_responsable: string | null;
  montant: number;
  numero_reception: string;
  statut: "EN_ATTENTE" | "EFFECTUE" | "REFUSE";
  motif: string | null;
  cree_le: string;
  traitee_le: string | null;
}

export async function listerDemandesReversementAdmin(): Promise<DemandeReversementAdmin[]> {
  const { data } = await clientApi.get<DemandeReversementAdmin[]>(
    "/api/v1/admin/demandes-reversement"
  );
  return data;
}

export async function traiterDemandeReversementAdmin(
  id: number,
  statut: "EFFECTUE" | "REFUSE",
  motif?: string
): Promise<DemandeReversementAdmin> {
  const { data } = await clientApi.patch<DemandeReversementAdmin>(
    `/api/v1/admin/demandes-reversement/${id}`,
    { statut, motif }
  );
  return data;
}

export async function listerJournauxAudit(): Promise<EntreeAudit[]> {
  const { data } = await clientApi.get<EntreeAudit[]>("/api/v1/admin/journaux-audit");
  return data;
}
