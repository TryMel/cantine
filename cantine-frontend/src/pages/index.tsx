import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

import { DonneesStructurees } from "@/components/DonneesStructurees/DonneesStructurees";
import { Seo } from "@/components/Seo/Seo";
import { CompteAReboursJ1 } from "@/composants/CompteAReboursJ1";
import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { obtenirConfigPublique } from "@/services/servicePublic";
import { routesRole } from "@/utilitaires/constantes/routes";

const etablissementStructure = {
  "@context": "https://schema.org",
  "@type": "FoodEstablishment",
  name: "Cantine",
  description: "Consultation des menus, réservation et achat de repas avec retrait par code ticket.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  servesCuisine: "Cuisine de cantine",
  priceRange: "FCFA"
};

const points: { icone: NomIcone; titre: string; texte: string }[] = [
  { icone: "horloge", titre: "J-1 ou Jour J", texte: "Réservez la veille ou achetez sur place selon le stock." },
  { icone: "promo", titre: "Promos cantine", texte: "Des réductions -10%, -20% ou -30% directement affichées." },
  { icone: "cadeau", titre: "Offrir un plat", texte: "Payez un repas à un ami avec un petit mot sur son ticket." },
  { icone: "parrainage", titre: "Parrainage", texte: "Invitez vos camarades et cumulez des bonus FCFA." }
];

export default function Accueil() {
  const routeur = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const [heureLimite, definirHeureLimite] = useState("20:00");

  useEffect(() => {
    if (routeur.isReady && utilisateur) void routeur.replace(routesRole[utilisateur.role]);
  }, [routeur, utilisateur]);

  useEffect(() => {
    void obtenirConfigPublique().then((cfg) => definirHeureLimite(cfg.heure_limite_reservation)).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen text-encre">
      <Seo
        titre="Cantine | Menus, réservations et tickets"
        description="Commandez vos repas à la cantine, réservez pour demain, parrainez vos amis et retirez avec votre code ticket."
        motsCles="cantine étudiante, menu cantine, réservation repas, ticket cantine"
        cheminCanonique="/"
      />
      <DonneesStructurees donnees={etablissementStructure} />
      <header className="border-b border-bord bg-white">
        <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5">
          <Link className="flex items-center gap-2 text-lg font-extrabold" href="/">
            <IconeCantine nom="cantine" taille={28} />
            Cantine
          </Link>
          <div className="flex items-center gap-2 text-sm font-semibold sm:gap-3">
            <Link className="hidden px-2 py-1.5 text-encre/70 hover:text-encre sm:inline" href="/menu-public">Menu</Link>
            <Link className="hidden px-2 py-1.5 text-encre/70 hover:text-encre sm:inline" href="/bienvenue">Découvrir</Link>
            <Link className="hidden px-2 py-1.5 text-encre/70 hover:text-encre sm:inline" href="/faq">FAQ</Link>
            <Link className="bouton-primaire !px-4 !py-2" href="/connexion">Connexion</Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
        <div className="max-w-2xl space-y-5 animate-apparait">
          <CompteAReboursJ1 heureLimite={heureLimite} />
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Votre cantine, sans la file d&apos;attente.
          </h1>
          <p className="text-base leading-relaxed text-encre/70 sm:text-lg">
            Réservez pour demain avant <strong>{heureLimite}</strong>, payez et présentez votre code au comptoir. Cadeaux, promos et parrainage inclus.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link className="bouton-primaire" href="/menu-public"><IconeCantine nom="plat" taille={20} /> Voir le menu</Link>
            <Link className="bouton-sombre" href="/inscription?role=etudiant"><IconeCantine nom="etudiant" taille={20} /> Compte étudiant</Link>
            <Link className="bouton-contour" href="/inscription?role=cantine"><IconeCantine nom="cuisiniere" taille={20} /> Ouvrir ma cantine</Link>
          </div>
          <Link className="inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-safran hover:underline" href="/bienvenue">
            <IconeCantine nom="aide" taille={16} /> Voir comment ça marche (4 écrans rapides) →
          </Link>
        </div>
        <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {points.map((item) => (
            <article className="carte p-5" key={item.titre}>
              <IconeCantine nom={item.icone} taille={34} />
              <h2 className="mt-3 font-bold text-encre">{item.titre}</h2>
              <p className="mt-1 text-sm text-encre/65">{item.texte}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
