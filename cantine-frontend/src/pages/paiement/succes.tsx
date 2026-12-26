import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

import { Seo } from "@/components/Seo/Seo";
import { verifierStatutPaiement, type StatutPaiement } from "@/services/servicePaiement";
import { messageErreur } from "@/services/clientApi";

export default function PaiementSucces() {
  const routeur = useRouter();
  const reference = typeof routeur.query.ref === "string" ? routeur.query.ref : "";
  const [statut, definirStatut] = useState<StatutPaiement | null>(null);
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(true);

  useEffect(() => {
    if (!routeur.isReady || !reference) return;
    let annule = false;
    let minuterie: ReturnType<typeof setTimeout>;
    let essais = 0;

    async function verifier(): Promise<void> {
      essais += 1;
      try {
        const resultat = await verifierStatutPaiement(reference);
        if (annule) return;
        definirStatut(resultat);
        definirErreur("");
        if (["paid", "dropped", "failed", "refunded", "refunded_partially", "partially_refunded"].includes(resultat.statut)) {
          definirChargement(false);
          return;
        }
      } catch (cause) {
        if (annule) return;
        definirErreur(messageErreur(cause));
      }
      if (essais >= 10) {
        definirChargement(false);
        return;
      }
      minuterie = setTimeout(() => void verifier(), 2000);
    }

    void verifier();
    return () => {
      annule = true;
      clearTimeout(minuterie);
    };
  }, [reference, routeur.isReady]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-creme px-4 py-10 text-encre">
      <Seo
        titre="Confirmation du paiement | Cantine"
        description="Vérification de la confirmation du paiement et du code ticket."
        cheminCanonique="/paiement/succes"
        public={false}
      />
      <section className="w-full max-w-xl rounded-3xl bg-white p-8 text-center shadow-sm">
        <p className="etiquette">Paiement Djamo</p>
        <h1 className="titre-page">Confirmation</h1>
        {!reference ? (
          <p className="message-erreur mt-6">La référence du paiement est absente.</p>
        ) : statut?.statut === "paid" ? (
          <>
            <p className="message-succes mt-6">Paiement confirmé. Votre commande est réservée.</p>
            <p className="mt-6 text-sm text-encre/60">Votre code ticket</p>
            <p className="my-3 font-mono text-4xl font-black tracking-widest">{statut.code_ticket ?? "En préparation"}</p>
            <Link className="bouton-primaire mt-4 inline-flex" href="/etudiant/tickets">Voir mes tickets</Link>
          </>
        ) : statut && ["dropped", "failed", "refunded", "refunded_partially", "partially_refunded"].includes(statut.statut) ? (
          <p className="message-erreur mt-6">Le paiement n&apos;a pas été confirmé. Vous pouvez consulter le menu et réessayer.</p>
        ) : (
          <>
            <p className="mt-6 text-encre/70">
              {chargement ? "Nous attendons la confirmation de Djamo…" : "La confirmation prend plus de temps que prévu. Consultez vos tickets dans quelques instants."}
            </p>
            {erreur && <p className="message-erreur mt-4">{erreur}</p>}
            {!chargement && <Link className="bouton-primaire mt-6 inline-flex" href="/etudiant/tickets">Voir mes tickets</Link>}
          </>
        )}
      </section>
    </main>
  );
}
