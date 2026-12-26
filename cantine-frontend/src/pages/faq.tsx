import Link from "next/link";
import { useState } from "react";

import { DonneesStructurees } from "@/components/DonneesStructurees/DonneesStructurees";
import { Seo } from "@/components/Seo/Seo";
import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";

const questions: { icone: NomIcone; q: string; r: string }[] = [
  { icone: "horloge", q: "Quand réserver pour demain ?", r: "Avant l'heure limite fixée par la cantine (20h00 par défaut). Le temps restant est affiché sur la page Menu." },
  { icone: "cuisiniere", q: "Comment ouvrir ma cantine ?", r: "Allez sur Inscription → Cantine, entrez le nom de votre établissement, votre code cantine marchand, votre nom et votre numéro." },
  { icone: "etudiant", q: "Comment se connecter en tant qu'étudiant ?", r: "Utilisez simplement votre matricule réduit + le tag code de votre cantine et votre mot de passe." },
  { icone: "cadeau", q: "Comment offrir un plat à un ami ?", r: "Dans votre panier, cochez « Offrir ce plat », indiquez le nom (et matricule/numéro) du destinataire et un petit mot." },
  { icone: "parrainage", q: "Comment fonctionne le parrainage ?", r: "Partagez votre code depuis votre Profil : chaque ami inscrit vous rapporte 200 FCFA de bonus (et 100 FCFA pour lui)." }
];

const faqStructure = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: questions.map(({ q, r }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } }))
};

export default function Faq() {
  const [ouverte, definirOuverte] = useState(0);
  return (
    <div className="min-h-screen text-encre">
      <Seo titre="FAQ | Cantine" description="Réponses courtes sur la réservation J-1, les comptes cantine, le parrainage et les cadeaux." cheminCanonique="/faq" />
      <DonneesStructurees donnees={faqStructure} />
      <header className="border-b border-bord bg-white">
        <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3.5">
          <Link className="flex items-center gap-2 text-lg font-extrabold" href="/"><IconeCantine nom="cantine" taille={26} /> Cantine</Link>
          <div className="flex items-center gap-3 text-sm font-semibold">
            <Link href="/menu-public">Menu</Link>
            <Link className="bouton-primaire !px-4 !py-2" href="/connexion">Connexion</Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="titre-page flex items-center gap-2.5"><IconeCantine nom="aide" taille={30} /> Questions fréquentes</h1>
        <div className="mt-6 space-y-2.5">
          {questions.map(({ icone, q, r }, i) => (
            <article className="carte overflow-hidden" key={q}>
              <button aria-expanded={ouverte === i} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-bold" onClick={() => definirOuverte(ouverte === i ? -1 : i)} type="button">
                <span className="inline-flex items-center gap-2.5"><IconeCantine nom={icone} taille={20} /> {q}</span>
                <span className="text-safran">{ouverte === i ? "−" : "+"}</span>
              </button>
              {ouverte === i && <p className="border-t border-bord px-5 py-4 text-sm leading-relaxed text-encre/70">{r}</p>}
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
