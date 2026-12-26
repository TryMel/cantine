import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Jetons, Utilisateur } from "@/types";

interface EtatAuth {
  utilisateur: Utilisateur | null;
  jetonAcces: string | null;
  jetonActualisation: string | null;
  connecter: (jetons: Jetons) => void;
  definirJetonAcces: (jeton: string) => void;
  deconnecter: () => void;
}

function definirCookie(nom: string, valeur: string): void {
  if (typeof document !== "undefined") {
    document.cookie = `${nom}=${encodeURIComponent(valeur)}; path=/; SameSite=Lax; Max-Age=604800`;
  }
}

export const utiliserMagasinAuth = create<EtatAuth>()(
  persist(
    (definir) => ({
      utilisateur: null,
      jetonAcces: null,
      jetonActualisation: null,
      connecter: (jetons) => {
        definir({
          utilisateur: jetons.utilisateur,
          jetonAcces: jetons.jeton_acces,
          jetonActualisation: jetons.jeton_actualisation
        });
        definirCookie("cantine-role", jetons.utilisateur.role);
        definirCookie("cantine-connecte", "oui");
      },
      definirJetonAcces: (jetonAcces) => definir({ jetonAcces }),
      deconnecter: () => {
        definir({ utilisateur: null, jetonAcces: null, jetonActualisation: null });
        definirCookie("cantine-role", "");
        definirCookie("cantine-connecte", "");
        localStorage.removeItem("cantine-tickets");
        localStorage.removeItem("cantine-panier");
      }
    }),
    {
      name: "cantine-auth",
      storage: createJSONStorage(() => window.localStorage),
      skipHydration: true,
      partialize: (etat) => ({
        utilisateur: etat.utilisateur,
        jetonAcces: etat.jetonAcces,
        jetonActualisation: etat.jetonActualisation
      })
    }
  )
);
