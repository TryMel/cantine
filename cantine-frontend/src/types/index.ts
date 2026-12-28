export type RoleUtilisateur = "ETUDIANT" | "DAME_CANTINE" | "ADMIN";
export type TypeCommande = "RESERVATION_J1" | "ACHAT_DIRECT_JOUR_J";
export type StatutCommande = "ATTENTE_PAIEMENT" | "EN_ATTENTE" | "SERVI" | "ANNULE";

export interface Utilisateur {
  id: number;
  nom_complet: string;
  email?: string | null;
  telephone?: string | null;
  photo_url?: string | null;
  matricule_etudiant?: string | null;
  code_cantine?: string | null;
  etablissement_id?: number | null;
  id_universite?: number | null;
  id_campus?: number | null;
  identifiant_unique?: string | null;
  code_parrainage?: string | null;
  bonus_parrainage?: string | number;
  role: RoleUtilisateur;
  est_actif: boolean;
}

export interface Jetons {
  jeton_acces: string;
  jeton_actualisation: string;
  type_jeton: string;
  utilisateur: Utilisateur;
}

export interface EtablissementPublic {
  id_universite: number;
  code_universite: string;
  sigle: string;
  nom_complet: string;
  ville: string;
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

export interface EtablissementAdmin {
  id: number;
  nom: string;
  code_cantine: string;
  telephone: string | null;
  est_actif: boolean;
  idcantine: number | null;
  nom_vendeuse: string | null;
  ids_etudiants: number[];
  nb_etudiants: number;
  cree_le: string;
}

export interface Categorie {
  id: number;
  nom: string;
}

export interface Plat {
  id: number;
  cree_par: number;
  categorie_id: number;
  nom: string;
  description: string | null;
  url_image: string | null;
  prix: string;
  reduction_pourcent?: number;
  prix_final?: string;
  date_service: string;
  heure_debut_service?: string | null;
  heure_fin_service?: string | null;
  quantite_totale: number;
  quantite_restante: number;
  quantite_reservee?: number;
  quantite_disponible?: number;
  max_par_personne: number;
  est_disponible: boolean;
}

export interface ArticleCommande {
  plat_id: number;
  nom_plat: string;
  quantite: number;
  prix_unitaire: string;
}

export interface Commande {
  id: number;
  code_ticket: string | null;
  etudiant_id: number;
  destinataire_id?: number | null;
  nom_etudiant: string;
  type_commande: TypeCommande;
  date_service: string;
  montant_total: string;
  remise_parrainage?: string;
  est_cadeau?: boolean;
  destinataire_nom?: string | null;
  destinataire_contact?: string | null;
  message_cadeau?: string | null;
  statut_paiement: string;
  statut: StatutCommande;
  valide_par: number | null;
  valide_le: string | null;
  cree_le: string;
  articles: ArticleCommande[];
}

export interface SoldeCantine {
  solde_valide: string;
  solde_en_attente: string;
  modifie_le: string;
}

export interface TransactionPortefeuille {
  id: number;
  commande_id: number | null;
  type_transaction: string;
  montant: string;
  description: string;
  cree_le: string;
}

export interface ConfigPublique {
  heure_limite_reservation: string;
  achats_directs_actifs: boolean;
  mode_simulation_actif: boolean;
  djamo_configure: boolean;
}

export interface InfosParrainage {
  code_parrainage: string;
  bonus_parrainage: string;
  nb_filleuls: number;
  filleuls: { nom: string; cree_le: string }[];
}

export interface SyntheseCantine {
  total_en_attente: number;
  reservations_j1: number;
  achats_jour_j: number;
  servies_aujourd_hui: number;
  recette_jour: string;
  plats_a_preparer: {
    plat_id: number;
    nom_plat: string;
    total: number;
    j1: number;
    jour_j: number;
  }[];
}

export interface ResumeAdmin {
  nb_utilisateurs: number;
  nb_etablissements?: number;
  nb_etudiants_actifs: number;
  nb_commandes_servies: number;
  nb_commandes_attente: number;
  nb_plats_actifs: number;
  volume_paye: string;
  solde_valide_total: string;
  solde_attente_total: string;
}

export interface PaiementAdmin {
  id: number;
  commande_id: number;
  montant: number | string;
  statut: string;
  statut_djamo?: string;
  operateur: string;
  reference_operateur: string;
  reference_externe?: string;
  cree_le?: string;
  paye_le?: string | null;
}

export interface EntreeAudit {
  id: number;
  action: string;
  details: string | null;
  utilisateur: string;
  cree_le: string;
}

export interface ProfilCompte extends Utilisateur {
  profil_etudiant?: ProfilEtudiant | null;
  profil_cantine?: ProfilCantine | null;
}

export interface ProfilEtudiant {
  photo_profil_url?: string | null;
  filiere?: string | null;
  niveau?: string | null;
  preferences_alimentaires?: string | null;
  allergies?: string | null;
  groupe_sanguin?: string | null;
  alias_recuperation?: string | null;
  theme_prefere?: "CLAIR" | "SOMBRE" | "SYSTEME";
  notifications_actives?: boolean;
}

export interface OptionsProfilEtudiant {
  niveaux: string[];
  filieres_par_niveau: Record<string, string[]>;
  preferences_alimentaires: string[];
  allergies: string[];
  groupes_sanguins: string[];
}

export interface ProfilCantine {
  nom_cantine?: string | null;
  logo_url?: string | null;
  description_cantine?: string | null;
  emplacement?: string | null;
  horaires_service?: string | null;
  telephone_reversement?: string | null;
  notifications_commandes?: boolean;
}

export interface UniversiteAdmin extends EtablissementPublic {
  statut: string;
  type_etablissement?: string | null;
  adresse?: string | null;
  telephone?: string | null;
  email?: string | null;
  description?: string | null;
}

export interface StatistiquesUniversite {
  nb_etudiants?: number;
  nb_cantines?: number;
  nb_campus?: number;
  nb_commandes?: number;
  [cle: string]: number | string | undefined;
}
