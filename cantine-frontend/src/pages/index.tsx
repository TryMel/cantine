import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect } from "react";

import { DonneesStructurees } from "@/components/DonneesStructurees/DonneesStructurees";
import { Seo } from "@/components/Seo/Seo";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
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

export default function Accueil() {
  const routeur = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);

  useEffect(() => {
    if (routeur.isReady && utilisateur) {
      void routeur.replace(routesRole[utilisateur.role]);
    }
  }, [routeur, utilisateur]);

  return (
    <main className="min-h-screen bg-creme text-encre">
      <Seo
        titre="Cantine | Menus et repas étudiants"
        description="Consultez les menus de la cantine, réservez votre repas pour demain ou achetez une portion disponible aujourd'hui."
        motsCles="cantine étudiante, menu cantine, réservation repas, achat repas"
        cheminCanonique="/"
      />
      <DonneesStructurees donnees={etablissementStructure} />
      <header className="border-b border-emerald-950/10 bg-white">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link className="text-xl font-black" href="/">Cantine<span className="text-feuille">.</span></Link>
          <div className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/menu-public">Menu public</Link>
            <Link href="/faq">FAQ</Link>
            <Link className="bouton-primaire !px-4 !py-2" href="/connexion">Connexion</Link>
          </div>
        </nav>
      </header>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-[1.2fr_0.8fr] md:items-center md:py-24">
        <div>
          <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
            Le menu de votre cantine, <span className="text-feuille">au même endroit.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-encre/65">
            Consultez les plats disponibles, réservez pour le lendemain avant l&apos;heure limite ou achetez sur place le jour même si le stock le permet.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className="bouton-primaire" href="/menu-public">Voir le menu public</Link>
            <Link className="rounded-2xl border border-emerald-950/15 bg-white px-5 py-3 font-semibold" href="/inscription">
              Créer un compte étudiant
            </Link>
          </div>
        </div>
        <aside className="rounded-3xl bg-white p-7 shadow-sm">
          <p className="etiquette">Comment ça marche ?</p>
          <ol className="mt-5 space-y-5">
            <li><span className="font-bold">1. Choisissez.</span> Parcourez les menus d&apos;aujourd&apos;hui et de demain.</li>
            <li><span className="font-bold">2. Réglez.</span> Le paiement confirme votre commande.</li>
            <li><span className="font-bold">3. Retirez.</span> Présentez votre code ticket au comptoir.</li>
          </ol>
          <Link className="mt-6 inline-flex font-semibold text-feuille" href="/faq">Lire les questions fréquentes →</Link>
        </aside>
      </section>
    </main>
  );
}
