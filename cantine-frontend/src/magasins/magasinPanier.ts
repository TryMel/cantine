import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Plat, TypeCommande } from "@/types";

export interface ArticlePanier {
  plat: Plat;
  quantite: number;
}

function stockDisponible(plat: Plat): number {
  return Math.max(0, plat.quantite_disponible ?? plat.quantite_restante - (plat.quantite_reservee ?? 0));
}

interface EtatPanier {
  typeCommande: TypeCommande;
  articles: ArticlePanier[];
  definirType: (type: TypeCommande) => boolean;
  ajouter: (plat: Plat) => { ok: boolean; limiteAtteinte?: boolean };
  changerQuantite: (platId: number, nouvelleQuantite: number) => void;
  retirer: (platId: number) => void;
  vider: () => void;
}

export const utiliserMagasinPanier = create<EtatPanier>()(
  persist(
    (definir, obtenir) => ({
      typeCommande: "ACHAT_DIRECT_JOUR_J",
      articles: [],
      definirType: (typeCommande) => {
        const etat = obtenir();
        if (etat.typeCommande === typeCommande) return false;
        const avaitDesArticles = etat.articles.length > 0;
        definir({ typeCommande, articles: [] });
        return avaitDesArticles;
      },
      ajouter: (plat) => {
        const dispo = stockDisponible(plat);
        if (dispo < 1) return { ok: false, limiteAtteinte: true };
        const plafond = Math.max(1, Math.min(plat.max_par_personne, dispo));
        const dejaPresent = obtenir().articles.find((article) => article.plat.id === plat.id);
        if (dejaPresent) {
          if (dejaPresent.quantite >= plafond) {
            return { ok: false, limiteAtteinte: true };
          }
          definir({
            articles: obtenir().articles.map((article) =>
              article.plat.id === plat.id
                ? { ...article, plat, quantite: Math.min(article.quantite + 1, plafond) }
                : article
            )
          });
          return { ok: true };
        }
        definir({ articles: [...obtenir().articles, { plat, quantite: 1 }] });
        return { ok: true };
      },
      changerQuantite: (platId, nouvelleQuantite) => {
        if (nouvelleQuantite <= 0) {
          definir({ articles: obtenir().articles.filter((article) => article.plat.id !== platId) });
          return;
        }
        definir({
          articles: obtenir().articles.map((article) => {
            if (article.plat.id !== platId) return article;
            const dispo = stockDisponible(article.plat);
            const plafond = Math.max(1, Math.min(article.plat.max_par_personne, dispo));
            return { ...article, quantite: Math.min(nouvelleQuantite, plafond) };
          })
        });
      },
      retirer: (platId) =>
        definir({ articles: obtenir().articles.filter((article) => article.plat.id !== platId) }),
      vider: () => definir({ articles: [] })
    }),
    {
      name: "cantine-panier",
      storage: createJSONStorage(() => window.localStorage),
      skipHydration: true
    }
  )
);
