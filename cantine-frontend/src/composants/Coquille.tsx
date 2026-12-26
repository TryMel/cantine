import Link from "next/link";
import { useRouter } from "next/router";
import type { PropsWithChildren } from "react";

import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import type { RoleUtilisateur } from "@/types";
import { routesRole } from "@/utilitaires/constantes/routes";

const navigation: Record<RoleUtilisateur, { titre: string; href: string }[]> = {
  ETUDIANT: [
    { titre: "Menu", href: "/etudiant/menu" },
    { titre: "Panier", href: "/etudiant/panier" },
    { titre: "Mes tickets", href: "/etudiant/tickets" },
    { titre: "Profil", href: "/etudiant/profil" }
  ],
  DAME_CANTINE: [],
  ADMIN: [
    { titre: "Tableau de bord", href: "/admin/tableau-de-bord" },
    { titre: "Utilisateurs", href: "/admin/utilisateurs" },
    { titre: "Transactions", href: "/admin/transactions" },
    { titre: "Paramètres", href: "/admin/parametres" }
  ]
};

export function Coquille({ children }: PropsWithChildren) {
  const router = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const deconnecter = utiliserMagasinAuth((etat) => etat.deconnecter);
  const liens = utilisateur ? navigation[utilisateur.role] : [];
  const hrefAccueil = utilisateur ? routesRole[utilisateur.role] : "/";

  function quitter(): void {
    deconnecter();
    void router.push("/connexion");
  }

  return (
    <div className="min-h-screen bg-creme text-encre">
      <header className="border-b border-emerald-950/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <Link className="text-xl font-black tracking-tight" href={hrefAccueil}>
            Cantine<span className="text-feuille">.</span>
          </Link>
          <nav className="flex flex-wrap gap-2 text-sm">
            {liens.map((lien) => (
              <Link className="rounded-full px-3 py-2 hover:bg-emerald-50" href={lien.href} key={lien.href}>
                {lien.titre}
              </Link>
            ))}
          </nav>
          <button className="text-sm font-semibold text-corail" onClick={quitter} type="button">
            Déconnexion
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
