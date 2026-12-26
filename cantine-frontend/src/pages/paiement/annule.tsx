import Link from "next/link";

import { Seo } from "@/components/Seo/Seo";

export default function PaiementAnnule() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-creme px-4 py-10 text-encre">
      <Seo
        titre="Paiement annulé | Cantine"
        description="Le paiement a été annulé ou a expiré. Vous pouvez revenir au menu pour choisir un repas."
        cheminCanonique="/paiement/annule"
        public={false}
      />
      <section className="w-full max-w-xl rounded-3xl bg-white p-8 text-center shadow-sm">
        <p className="etiquette">Paiement Djamo</p>
        <h1 className="titre-page">Paiement annulé</h1>
        <p className="mt-5 leading-7 text-encre/70">
          Le paiement a été annulé ou la demande a expiré. Une charge non réglée peut expirer après une heure. Aucune commande ne sera confirmée sans paiement validé.
        </p>
        <Link className="bouton-primaire mt-7 inline-flex" href="/etudiant/menu">Retourner au menu</Link>
      </section>
    </main>
  );
}
