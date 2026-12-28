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
  universite_id?: number | null;
  id_universite?: number | null;
  id_campus?: number | null;
  identifiant_unique?: string | null;
  nom_cantine?: string | null;
  sigle_universite?: string | null;
  profil_etudiant?: {
    photo_profil_url?: string | null;
    filiere?: string | null;
    niveau?: string | null;
    preferences_alimentaires?: string | null;
    allergies?: string | null;
    groupe_sanguin?: string | null;
    alias_recuperation?: string | null;
    theme_prefere?: "CLAIR" | "SOMBRE" | "SYSTEME";
    notifications_actives?: boolean;
  } | null;
  profil_cantine?: {
    nom_cantine?: string;
    description_cantine?: string | null;
    emplacement?: string | null;
    horaires_service?: string | null;
    telephone_reversement?: string | null;
    notifications_commandes?: boolean;
    logo_url?: string | null;
  } | null;
  role: RoleUtilisateur;
  est_actif: boolean;
}

export interface Jetons {
  jeton_acces: string;
  jeton_actualisation: string;
  type_jeton: string;
  utilisateur: Utilisateur;
}

export interface Plat {
  id: number;
  categorie_id: number;
  nom_categorie?: string | null;
  nom_cantine?: string | null;
  logo_cantine_url?: string | null;
  universite_id?: number | null;
  nom_universite?: string | null;
  localisation_universite?: string | null;
  heure_debut_service?: string | null;
  heure_fin_service?: string | null;
  nom: string;
  description: string | null;
  url_image: string | null;
  prix: number | string;
  prix_final?: number | string | null;
  reduction_pourcent?: number;
  date_service: string;
  quantite_restante: number;
  quantite_disponible?: number;
  quantite_reservee?: number;
  quantite_totale?: number;
  est_disponible?: boolean;
  max_par_personne?: number;
}

export interface ArticleCommande {
  plat_id: number;
  nom_plat: string;
  quantite: number;
  prix_unitaire: number | string;
}

export interface Commande {
  id: number;
  code_ticket: string | null;
  etudiant_id: number;
  destinataire_id?: number | null;
  nom_etudiant: string;
  type_commande: TypeCommande;
  date_service: string;
  montant_total: number | string;
  statut_paiement: string;
  statut: StatutCommande;
  est_cadeau?: boolean;
  destinataire_nom?: string | null;
  valide_par: number | null;
  valide_le: string | null;
  articles: ArticleCommande[];
}

export interface PaiementInitialisation {
  url_paiement: string;
  reference: string;
  id_charge: string;
}

export interface PaiementStatut {
  statut: string;
  code_ticket: string | null;
  commande_id: number;
}

export interface Portefeuille {
  solde_valide: number | string;
  solde_en_attente: number | string;
  modifie_le: string;
}

export interface TransactionPortefeuille {
  id: number;
  commande_id: number | null;
  type_transaction: string;
  montant: number | string;
  description: string;
  cree_le: string;
}

export interface Categorie {
  id: number;
  nom: string;
}

export interface ArticlePanier {
  plat_id: number;
  quantite: number;
  type_commande: TypeCommande;
  nom_cantine?: string | null;
  universite_id?: number | null;
}

export interface CreationPlat {
  categorie_id: number;
  nom: string;
  description: string | null;
  prix: number;
  date_service: string;
  quantite_totale: number;
  max_par_personne: number;
  url_image: string | null;
}

export interface ModificationPlat {
  categorie_id?: number;
  nom?: string;
  description?: string | null;
  prix?: number;
  date_service?: string;
  quantite_totale?: number;
  quantite_restante?: number;
  max_par_personne?: number;
  est_disponible?: boolean;
  url_image?: string | null;
}
