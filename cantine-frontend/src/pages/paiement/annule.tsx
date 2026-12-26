import Link from "next/link";

import { Seo } from "@/components/Seo/Seo";
import { IconeCantine } from "@/composants/IconeCantine";

export default function PaiementAnnule() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 text-encre">
      <Seo titre="Paiement annulé | Cantine" description="Paiement annulé." cheminCanonique="/paiement/annule" public={false} />
      <section className="carte flex w-full max-w-md flex-col items-center p-7 text-center animate-apparait">
        <IconeCantine nom="annuler" taille={52} />
        <h1 className="mt-3 text-2xl font-extrabold">Paiement annulé</h1>
        <p className="mt-2 text-sm text-encre/65">Aucune commande n&apos;est confirmée et le stock est libéré.</p>
        <Link className="bouton-primaire mt-6" href="/etudiant/menu">Retour au menu</Link>
      </section>
    </main>
  );
}
