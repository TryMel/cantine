import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";

import { Seo } from "@/components/Seo/Seo";
import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";

interface Ecran { icone: NomIcone; role: string; titre: string; texte: string; point: string; cta: string; href: string; }

const ecrans: Ecran[] = [
  { icone: "cuisiniere", role: "Cantine · 1/2", titre: "Publiez vos plats en 30 secondes", texte: "Photo, prix, nombre de parts et promos (-10%, -20%, -30%) pour écouler plus vite.", point: "Zéro sur-vente : le stock se met à jour tout seul.", cta: "Ouvrir ma cantine", href: "/inscription?role=cantine" },
  { icone: "valider", role: "Cantine · 2/2", titre: "Encaissez avant de servir", texte: "Chaque commande payée entre dans votre file. Saisissez le code ticket pour créditer votre solde.", point: "Connexion rapide avec votre code cantine marchand.", cta: "Ouvrir ma cantine", href: "/inscription?role=cantine" },
  { icone: "etudiant", role: "Étudiant · 1/2", titre: "Réservez sans faire la queue", texte: "Commandez pour demain avant l'heure limite ou achetez aujourd'hui s'il reste des parts.", point: "Votre ticket QR reste lisible même sans connexion.", cta: "Créer mon compte étudiant", href: "/inscription?role=etudiant" },
  { icone: "cadeau", role: "Étudiant · 2/2", titre: "Offrez un plat & parrainez", texte: "Partagez votre code pour gagner du bonus à chaque ami inscrit, ou offrez un repas en un clic.", point: "Connexion courte : matricule + tag de votre cantine.", cta: "Commencer maintenant", href: "/inscription?role=etudiant" }
];

export default function Bienvenue() {
  const routeur = useRouter();
  const [etape, definirEtape] = useState(0);
  const courant = ecrans[etape];
  const dernier = etape === ecrans.length - 1;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 text-encre">
      <Seo titre="Bienvenue | Cantine" description="Découvrez Cantine en 4 étapes : 2 pour la cantine, 2 pour les étudiants." cheminCanonique="/bienvenue" />
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between text-sm">
          <Link className="flex items-center gap-2 font-extrabold" href="/"><IconeCantine nom="cantine" taille={24} /> Cantine</Link>
          <Link className="font-semibold text-encre/55 hover:text-encre" href="/connexion">Passer</Link>
        </div>
        <section className="carte p-7 text-center animate-apparait" key={etape}>
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-sable">
            <IconeCantine nom={courant.icone} taille={48} />
          </div>
          <p className="etiquette">{courant.role}</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight">{courant.titre}</h1>
          <p className="mt-3 text-sm leading-relaxed text-encre/70">{courant.texte}</p>
          <p className="mt-4 rounded-xl bg-creme px-4 py-2.5 text-xs font-semibold text-encre/80">{courant.point}</p>
          <div className="mt-6 flex justify-center gap-2">
            {ecrans.map((e, i) => (
              <button aria-label={`Écran ${i + 1}`} className={`h-2 rounded-full transition-all ${i === etape ? "w-7 bg-safran" : "w-2 bg-bord"}`} key={e.role} onClick={() => definirEtape(i)} type="button" />
            ))}
          </div>
          <div className="mt-6 flex gap-2.5">
            {etape > 0 && <button className="bouton-contour" onClick={() => definirEtape(etape - 1)} type="button">←</button>}
            <button className="bouton-primaire flex-1" onClick={() => (dernier ? void routeur.push(courant.href) : definirEtape(etape + 1))} type="button">
              {dernier ? courant.cta : "Suivant →"}
            </button>
          </div>
        </section>
        <div className="grid grid-cols-2 gap-2.5 text-center text-xs font-semibold">
          <button className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 ${etape < 2 ? "border-safran bg-white text-safran" : "border-bord bg-white/60 text-encre/60"}`} onClick={() => definirEtape(0)} type="button">
            <IconeCantine nom="cuisiniere" taille={16} /> Côté cantine
          </button>
          <button className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 ${etape >= 2 ? "border-safran bg-white text-safran" : "border-bord bg-white/60 text-encre/60"}`} onClick={() => definirEtape(2)} type="button">
            <IconeCantine nom="etudiant" taille={16} /> Côté étudiant
          </button>
        </div>
      </div>
    </main>
  );
}
