import Link from "next/link";

import { DonneesStructurees } from "@/components/DonneesStructurees/DonneesStructurees";
import { Seo } from "@/components/Seo/Seo";

const questions = [
  {
    question: "Quand dois-je réserver un repas ?",
    reponse:
      "Une réservation J-1 concerne le repas du lendemain. Elle doit être payée avant l'heure limite configurée; celle-ci est fixée par défaut à 20 h."
  },
  {
    question: "Puis-je acheter un repas le jour même ?",
    reponse:
      "Oui, si les achats directs du jour sont activés par l'administration et si le plat choisi dispose encore de portions."
  },
  {
    question: "Le paiement est-il obligatoire ?",
    reponse:
      "Oui. Une commande n'est confirmée qu'après la confirmation du paiement par le service de paiement. Une redirection vers le site du prestataire ne suffit pas."
  },
  {
    question: "Comment retirer mon repas ?",
    reponse:
      "Après confirmation du paiement, un code ticket unique apparaît dans vos tickets. Présentez-le au comptoir; le personnel de cantine le valide lors du retrait."
  },
  {
    question: "Quels sont les horaires de retrait ?",
    reponse:
      "L'application fixe l'heure limite des réservations J-1 (20 h par défaut), mais ne publie pas d'horaire de retrait commun. Vérifiez les horaires affichés par votre cantine."
  }
];

const faqStructure = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: questions.map(({ question, reponse }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: reponse }
  }))
};

export default function Faq() {
  return (
    <main className="min-h-screen bg-creme text-encre">
      <Seo
        titre="Questions fréquentes | Cantine"
        description="Comprendre les réservations J-1, l'achat de repas le jour même, le paiement et le retrait avec code ticket."
        motsCles="FAQ cantine, réservation J-1, achat repas, paiement, ticket cantine"
        cheminCanonique="/faq"
      />
      <DonneesStructurees donnees={faqStructure} />
      <header className="border-b border-emerald-950/10 bg-white">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link className="text-xl font-black" href="/">Cantine<span className="text-feuille">.</span></Link>
          <div className="flex gap-4 text-sm font-semibold">
            <Link href="/menu-public">Menu public</Link>
            <Link href="/connexion">Connexion</Link>
          </div>
        </nav>
      </header>
      <section className="mx-auto max-w-3xl px-4 py-12">
        <p className="etiquette">Aide pratique</p>
        <h1 className="titre-page">Questions fréquentes</h1>
        <div className="mt-8 space-y-4">
          {questions.map(({ question, reponse }) => (
            <article className="rounded-2xl bg-white p-6 shadow-sm" key={question}>
              <h2 className="text-lg font-bold">{question}</h2>
              <p className="mt-2 leading-7 text-encre/70">{reponse}</p>
            </article>
          ))}
        </div>
        <Link className="mt-8 inline-flex font-semibold text-feuille" href="/menu-public">
          Consulter le menu public →
        </Link>
      </section>
    </main>
  );
}
