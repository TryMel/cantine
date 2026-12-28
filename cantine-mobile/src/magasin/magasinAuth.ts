import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

import type { ArticlePanier, Jetons, RoleUtilisateur, TypeCommande, Utilisateur } from "@/types";

const CLE_SESSION = "cantine-session";
type ThemePrefere = "CLAIR" | "SOMBRE" | "SYSTEME";

function themeUtilisateur(utilisateur: Utilisateur): ThemePrefere {
  return utilisateur.profil_etudiant?.theme_prefere ?? "CLAIR";
}

interface SessionSecurisee {
  jeton_acces: string;
  jeton_actualisation: string;
  utilisateur: Utilisateur;
}

interface EtatMagasinAuth {
  utilisateur: Utilisateur | null;
  themeApplication: ThemePrefere;
  jetonAcces: string | null;
  jetonActualisation: string | null;
  panier: ArticlePanier[];
  initialisationTerminee: boolean;
  erreurInitialisation: string | null;
  initialiser: () => Promise<void>;
  connecter: (jetons: Jetons) => Promise<void>;
  mettreAJourUtilisateur: (utilisateur: Utilisateur) => Promise<void>;
  deconnecter: () => Promise<void>;
  definirJetonAcces: (jeton: string) => Promise<void>;
  ajouterAuPanier: (article: ArticlePanier) => void;
  retirerDuPanier: (platId: number, typeCommande: TypeCommande) => void;
  viderPanier: (typeCommande?: TypeCommande) => void;
}

function estRoleUtilisateur(valeur: unknown): valeur is RoleUtilisateur {
  return valeur === "ETUDIANT" || valeur === "DAME_CANTINE" || valeur === "ADMIN";
}

function estSessionSecurisee(valeur: unknown): valeur is SessionSecurisee {
  if (typeof valeur !== "object" || valeur === null) return false;
  const session = valeur as Partial<SessionSecurisee>;
  return (
    typeof session.jeton_acces === "string" &&
    typeof session.jeton_actualisation === "string" &&
    typeof session.utilisateur === "object" &&
    session.utilisateur !== null &&
    typeof session.utilisateur.id === "number" &&
    typeof session.utilisateur.nom_complet === "string" &&
    estRoleUtilisateur(session.utilisateur.role)
  );
}

export const utiliserMagasinAuth = create<EtatMagasinAuth>((definir, obtenir) => ({
  utilisateur: null,
  themeApplication: "CLAIR",
  jetonAcces: null,
  jetonActualisation: null,
  panier: [],
  initialisationTerminee: false,
  erreurInitialisation: null,
  initialiser: async () => {
    definir({ erreurInitialisation: null, initialisationTerminee: false });
    try {
      const contenu = await SecureStore.getItemAsync(CLE_SESSION);
      if (!contenu) return;
      const valeur: unknown = JSON.parse(contenu);
      if (!estSessionSecurisee(valeur)) {
        await SecureStore.deleteItemAsync(CLE_SESSION);
        throw new Error("La session enregistrée est invalide. Reconnectez-vous.");
      }
      definir({
        utilisateur: valeur.utilisateur,
        themeApplication: themeUtilisateur(valeur.utilisateur),
        jetonAcces: valeur.jeton_acces,
        jetonActualisation: valeur.jeton_actualisation
      });
    } catch (cause) {
      definir({
        erreurInitialisation:
          cause instanceof Error
            ? cause.message
            : "Impossible de restaurer la session sécurisée."
      });
    } finally {
      definir({ initialisationTerminee: true });
    }
  },
  connecter: async (jetons) => {
    const session: SessionSecurisee = {
      jeton_acces: jetons.jeton_acces,
      jeton_actualisation: jetons.jeton_actualisation,
      utilisateur: jetons.utilisateur
    };
    await SecureStore.setItemAsync(CLE_SESSION, JSON.stringify(session));
    definir({
      utilisateur: jetons.utilisateur,
      themeApplication: themeUtilisateur(jetons.utilisateur),
      jetonAcces: jetons.jeton_acces,
      jetonActualisation: jetons.jeton_actualisation,
      erreurInitialisation: null
    });
  },
  mettreAJourUtilisateur: async (utilisateur) => {
    const etat = obtenir();
    if (!etat.jetonAcces || !etat.jetonActualisation) {
      throw new Error("Session absente. Reconnectez-vous pour modifier votre profil.");
    }
    const session: SessionSecurisee = {
      jeton_acces: etat.jetonAcces,
      jeton_actualisation: etat.jetonActualisation,
      utilisateur
    };
    await SecureStore.setItemAsync(CLE_SESSION, JSON.stringify(session));
    definir({ utilisateur, themeApplication: themeUtilisateur(utilisateur) });
  },
  deconnecter: async () => {
    await SecureStore.deleteItemAsync(CLE_SESSION);
    definir({
      utilisateur: null,
      themeApplication: "CLAIR",
      jetonAcces: null,
      jetonActualisation: null,
      panier: []
    });
  },
  definirJetonAcces: async (jetonAcces) => {
    const etat = obtenir();
    if (!etat.utilisateur || !etat.jetonActualisation) return;
    const session: SessionSecurisee = {
      jeton_acces: jetonAcces,
      jeton_actualisation: etat.jetonActualisation,
      utilisateur: etat.utilisateur
    };
    await SecureStore.setItemAsync(CLE_SESSION, JSON.stringify(session));
    definir({ jetonAcces });
  },
  ajouterAuPanier: (article) => {
    definir((etat) => {
      if (
        etat.panier.some(
          (ligne) =>
            ligne.plat_id === article.plat_id &&
            ligne.type_commande === article.type_commande
        )
      ) {
        return etat;
      }
      return { panier: [...etat.panier, article] };
    });
  },
  retirerDuPanier: (platId, typeCommande) => {
    definir((etat) => ({
      panier: etat.panier.filter(
        (ligne) =>
          ligne.plat_id !== platId || ligne.type_commande !== typeCommande
      )
    }));
  },
  viderPanier: (typeCommande) => {
    definir((etat) => ({
      panier: typeCommande
        ? etat.panier.filter((ligne) => ligne.type_commande !== typeCommande)
        : []
    }));
  }
}));
