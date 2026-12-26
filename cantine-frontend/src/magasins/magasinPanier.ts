import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Plat, TypeCommande } from "@/types";

interface ArticlePanier {
  plat: Plat;
  quantite: number;
}

interface EtatPanier {
  typeCommande: TypeCommande;
  articles: ArticlePanier[];
  definirType: (type: TypeCommande) => void;
  ajouter: (plat: Plat) => void;
  retirer: (platId: number) => void;
  vider: () => void;
}

export const utiliserMagasinPanier = create<EtatPanier>()(
  persist(
    (definir, obtenir) => ({
      typeCommande: "ACHAT_DIRECT_JOUR_J",
      articles: [],
      definirType: (typeCommande) =>
        definir((etat) => etat.typeCommande === typeCommande ? {} : { typeCommande, articles: [] }),
      ajouter: (plat) => {
        const dejaPresent = obtenir().articles.find((article) => article.plat.id === plat.id);
        if (dejaPresent) {
          definir({
            articles: obtenir().articles.map((article) =>
              article.plat.id === plat.id
                ? { ...article, quantite: Math.min(article.quantite + 1, plat.max_par_personne, plat.quantite_restante) }
                : article
            )
          });
        } else {
          definir({ articles: [...obtenir().articles, { plat, quantite: 1 }] });
        }
      },
      retirer: (platId) =>
        definir({ articles: obtenir().articles.filter((article) => article.plat.id !== platId) }),
      vider: () => definir({ articles: [] })
    }),
    { name: "cantine-panier", storage: createJSONStorage(() => window.localStorage), skipHydration: true }
  )
);
