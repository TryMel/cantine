export type RoleUtilisateur = "ETUDIANT" | "DAME_CANTINE" | "ADMIN";
export type TypeCommande = "RESERVATION_J1" | "ACHAT_DIRECT_JOUR_J";
export type StatutCommande = "ATTENTE_PAIEMENT" | "EN_ATTENTE" | "SERVI" | "ANNULE";

export interface Utilisateur {
  id: number;
  nom_complet: string;
  email: string;
  telephone?: string | null;
  photo_url?: string | null;
  matricule_etudiant: string | null;
  code_cantine?: string | null;
  etablissement_id?: number | null;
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
  id: number;
  nom: string;
  code_cantine: string;
}

export interface EtablissementAdmin extends EtablissementPublic {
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
