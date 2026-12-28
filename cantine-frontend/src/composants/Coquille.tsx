import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState, type PropsWithChildren } from "react";

import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { utiliserMagasinPanier } from "@/magasins/magasinPanier";
import type { RoleUtilisateur } from "@/types";
import { routesRole } from "@/utilitaires/constantes/routes";
import { appliquerThemeInterface } from "@/utilitaires/theme";

interface LienNav {
  icone: NomIcone;
  titre: string;
  court: string;
  href: string;
}

const navigation: Record<RoleUtilisateur, LienNav[]> = {
  ETUDIANT: [
    { icone: "plat", titre: "Menu", court: "Menu", href: "/etudiant/menu" },
    { icone: "panier", titre: "Panier", court: "Panier", href: "/etudiant/panier" },
    { icone: "ticket", titre: "Tickets", court: "Tickets", href: "/etudiant/tickets" },
    { icone: "file", titre: "Notifications", court: "Alertes", href: "/etudiant/notifications" },
    { icone: "parrainage", titre: "Profil", court: "Profil", href: "/etudiant/profil" }
  ],
  DAME_CANTINE: [
    { icone: "accueil", titre: "Accueil", court: "Accueil", href: "/cantine/tableau-de-bord" },
    { icone: "cuisiniere", titre: "Plats", court: "Plats", href: "/cantine/plats" },
    { icone: "file", titre: "File", court: "File", href: "/cantine/liste-attente" },
    { icone: "valider", titre: "Valider", court: "Valider", href: "/cantine/validation" },
    { icone: "solde", titre: "Solde", court: "Solde", href: "/cantine/solde" },
    { icone: "file", titre: "Notifications", court: "Alertes", href: "/cantine/notifications" },
    { icone: "horloge", titre: "Horaires", court: "Horaires", href: "/cantine/horaires" },
    { icone: "parrainage", titre: "Mon compte", court: "Compte", href: "/cantine/profil" }
  ],
  ADMIN: [
    { icone: "stats", titre: "Aperçu", court: "Aperçu", href: "/admin/tableau-de-bord" },
    { icone: "ecole", titre: "Universités", court: "Universités", href: "/admin/universites" },
    { icone: "etudiant", titre: "Comptes", court: "Comptes", href: "/admin/utilisateurs" },
    { icone: "file", titre: "Annonces", court: "Annonces", href: "/admin/annonces" },
    { icone: "carte", titre: "Finance", court: "Finance", href: "/admin/transactions" },
    { icone: "reglages", titre: "Réglages", court: "Réglages", href: "/admin/parametres" }
  ]
};

export function Coquille({ children }: PropsWithChildren) {
  const router = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const deconnecter = utiliserMagasinAuth((etat) => etat.deconnecter);
  const articles = utiliserMagasinPanier((etat) => etat.articles);
  const [horsLigne, definirHorsLigne] = useState(false);
  const nbPanier = articles.reduce((somme, a) => somme + a.quantite, 0);

  useEffect(() => {
    const sync = () => definirHorsLigne(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  const liens = utilisateur ? navigation[utilisateur.role] : [];
  const hrefAccueil = utilisateur ? routesRole[utilisateur.role] : "/";

  function quitter(): void {
    deconnecter();
    appliquerThemeInterface("SYSTEME");
    void router.push("/connexion");
  }

  return (
    <div className="min-h-screen pb-24 text-encre md:pb-10">
      {horsLigne && (
        <div className="flex items-center justify-center gap-2 bg-encre px-4 py-2 text-center text-xs font-medium text-amber-200" role="status">
          <IconeCantine nom="horsligne" taille={16} />
          Hors connexion — vos tickets enregistrés restent disponibles.
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-bord bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link className="flex items-center gap-2 text-lg font-extrabold tracking-tight" href={hrefAccueil}>
            <IconeCantine nom="cantine" taille={26} />
            <span>Cantine</span>
          </Link>

          <nav aria-label="Navigation principale" className="hidden items-center gap-1 md:flex">
            {liens.map((lien) => {
              const actif = router.pathname === lien.href;
              const estPanier = lien.href === "/etudiant/panier";
              return (
                <Link
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    actif ? "bg-encre text-white" : "text-encre/70 hover:bg-sable hover:text-encre"
                  }`}
                  href={lien.href}
                  key={lien.href}
                >
                  <IconeCantine nom={lien.icone} taille={18} />
                  <span>{lien.titre}</span>
                  {estPanier && nbPanier > 0 && (
                    <span className="ml-0.5 rounded-full bg-safran px-1.5 text-[11px] font-bold text-white tabular-nums">
                      {nbPanier}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            {utilisateur?.code_cantine && (
              <span className="hidden rounded-lg bg-sable px-2.5 py-1 font-mono text-xs font-bold text-encre sm:inline">
                #{utilisateur.code_cantine}
              </span>
            )}
            <button
              className="rounded-lg border border-bord px-3 py-1.5 text-xs font-semibold text-corail transition hover:bg-rose-50"
              onClick={quitter}
              type="button"
            >
              Sortir
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8 animate-apparait">{children}</main>

      {liens.length > 0 && (
        <nav
          aria-label="Navigation mobile"
          className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-bord bg-white px-2 py-2 md:hidden"
        >
          {liens.map((lien) => {
            const actif = router.pathname === lien.href;
            const estPanier = lien.href === "/etudiant/panier";
            return (
              <Link
                className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold ${
                  actif ? "bg-sable text-encre" : "text-encre/60"
                }`}
                href={lien.href}
                key={lien.href}
              >
                <IconeCantine nom={lien.icone} taille={22} />
                <span>{lien.court}</span>
                {estPanier && nbPanier > 0 && (
                  <span className="absolute right-2 top-0.5 rounded-full bg-safran px-1.5 text-[10px] font-bold text-white">
                    {nbPanier}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
