export type RoleUtilisateur = "ETUDIANT" | "DAME_CANTINE" | "ADMIN";
export type TypeCommande = "RESERVATION_J1" | "ACHAT_DIRECT_JOUR_J";
export type StatutCommande = "ATTENTE_PAIEMENT" | "EN_ATTENTE" | "SERVI" | "ANNULE";

export interface Utilisateur {
  id: number;
  nom_complet: string;
  email: string;
  matricule_etudiant: string | null;
  role: RoleUtilisateur;
  est_actif: boolean;
}

export interface Jetons {
  jeton_acces: string;
  jeton_actualisation: string;
  type_jeton: string;
  utilisateur: Utilisateur;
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
  date_service: string;
  quantite_totale: number;
  quantite_restante: number;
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
