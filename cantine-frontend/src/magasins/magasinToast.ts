import { create } from "zustand";

export type TypeToast = "succes" | "erreur" | "info";

export interface Toast {
  id: number;
  type: TypeToast;
  message: string;
}

interface EtatToast {
  toasts: Toast[];
  notifier: (message: string, type?: TypeToast) => void;
  fermer: (id: number) => void;
}

let compteur = 1;

export const utiliserMagasinToast = create<EtatToast>((definir) => ({
  toasts: [],
  notifier: (message, type = "succes") => {
    const id = compteur++;
    definir((etat) => ({
      toasts: [...etat.toasts.slice(-3), { id, type, message }]
    }));
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        definir((etat) => ({
          toasts: etat.toasts.filter((toast) => toast.id !== id)
        }));
      }, 3600);
    }
  },
  fermer: (id) =>
    definir((etat) => ({
      toasts: etat.toasts.filter((toast) => toast.id !== id)
    }))
}));
