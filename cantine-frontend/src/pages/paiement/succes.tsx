import Link from "next/link";
import { useRouter } from "next/router";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";

import { Seo } from "@/components/Seo/Seo";
import { IconeCantine } from "@/composants/IconeCantine";
import { messageErreur } from "@/services/clientApi";
import { verifierStatutPaiement, type StatutPaiement } from "@/services/servicePaiement";

export default function PaiementSucces() {
  const routeur = useRouter();
  const reference = typeof routeur.query.ref === "string" ? routeur.query.ref : "";
  const [statut, definirStatut] = useState<StatutPaiement | null>(null);
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(true);

  useEffect(() => {
    if (!routeur.isReady || !reference) return;
    let annule = false; let minuterie: ReturnType<typeof setTimeout>; let essais = 0;
    async function verifier(): Promise<void> {
      essais += 1;
      try {
        const res = await verifierStatutPaiement(reference);
        if (annule) return;
        definirStatut(res); definirErreur("");
        if (["paid", "dropped", "failed", "refunded", "refunded_partially", "partially_refunded"].includes(res.statut)) { definirChargement(false); return; }
      } catch (cause) { if (annule) return; definirErreur(messageErreur(cause)); }
      if (essais >= 10) { definirChargement(false); return; }
      minuterie = setTimeout(() => void verifier(), 2000);
    }
    void verifier();
    return () => { annule = true; clearTimeout(minuterie); };
  }, [reference, routeur.isReady]);

  const paye = statut?.statut === "paid";

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 text-encre">
      <Seo titre="Confirmation | Cantine" description="Confirmation du paiement." cheminCanonique="/paiement/succes" public={false} />
      <section className="carte flex w-full max-w-md flex-col items-center p-7 text-center animate-apparait">
        {!reference ? (
          <>
            <IconeCantine nom="erreur" taille={48} />
            <h1 className="mt-3 text-xl font-extrabold">Référence manquante</h1>
            <Link className="bouton-primaire mt-5" href="/etudiant/menu">Retour au menu</Link>
          </>
        ) : paye ? (
          <>
            <IconeCantine nom="valider" taille={54} />
            <h1 className="mt-3 text-2xl font-extrabold">Paiement confirmé</h1>
            <p className="mt-1 text-sm text-encre/65">Présentez ce code au comptoir.</p>
            <div className="my-5 w-full rounded-xl border border-dashed border-bord bg-creme p-5">
              <p className="font-mono text-3xl font-bold tracking-wider text-safran">{statut.code_ticket ?? "En cours"}</p>
              {statut.code_ticket && (
                <div className="mx-auto mt-4 w-fit rounded-xl border border-bord bg-white p-2.5">
                  <QRCodeSVG fgColor="#1F1A17" size={110} value={statut.code_ticket} />
                </div>
              )}
            </div>
            <Link className="bouton-primaire w-full" href="/etudiant/tickets">Voir mes tickets</Link>
          </>
        ) : statut && ["dropped", "failed", "refunded", "refunded_partially", "partially_refunded"].includes(statut.statut) ? (
          <>
            <IconeCantine nom="annuler" taille={48} />
            <h1 className="mt-3 text-xl font-extrabold">Paiement non confirmé</h1>
            <p className="mt-2 text-sm text-encre/65">Votre part a été remise en stock.</p>
            <Link className="bouton-primaire mt-5" href="/etudiant/menu">Retour au menu</Link>
          </>
        ) : (
          <>
            <IconeCantine nom="attente" taille={48} />
            <h1 className="mt-3 text-xl font-extrabold">Vérification…</h1>
            <p className="mt-2 text-sm text-encre/65">{chargement ? "Attente de confirmation Djamo…" : "Vérifiez vos tickets dans un instant."}</p>
            {erreur && <p className="message-erreur mt-4">{erreur}</p>}
            {!chargement && <Link className="bouton-primaire mt-5" href="/etudiant/tickets">Voir mes tickets</Link>}
          </>
        )}
      </section>
    </main>
  );
}
