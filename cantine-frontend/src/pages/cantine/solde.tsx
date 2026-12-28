import { useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { IconeCantine } from "@/composants/IconeCantine";
import { messageErreur } from "@/services/clientApi";
import { demanderReversement, listerDemandesReversement, listerTransactions, obtenirSolde } from "@/services/servicePortefeuille";
import type { DemandeReversement } from "@/services/servicePortefeuille";
import type { SoldeCantine, TransactionPortefeuille } from "@/types";
import { formaterDate } from "@/utilitaires/aides/formatDate";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function SoldeCantine() {
  const [solde, definirSolde] = useState<SoldeCantine | null>(null);
  const [transactions, definirTransactions] = useState<TransactionPortefeuille[]>([]);
  const [demandes, definirDemandes] = useState<DemandeReversement[]>([]);
  const [montantDemande, definirMontantDemande] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  useEffect(() => {
    void Promise.all([obtenirSolde(), listerTransactions(), listerDemandesReversement()])
      .then(([p, liste, reversements]) => { definirSolde(p); definirTransactions(liste); definirDemandes(reversements); })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)));
  }, []);

  async function soumettreDemande() {
    const montant = Number(montantDemande);
    if (!Number.isInteger(montant) || montant <= 0) {
      definirErreur("Saisissez un montant entier en FCFA, supérieur à zéro.");
      return;
    }
    definirErreur("");
    definirEnCours(true);
    try {
      await demanderReversement(montant);
      definirMontantDemande("");
      const [p, liste, reversements] = await Promise.all([
        obtenirSolde(),
        listerTransactions(),
        listerDemandesReversement()
      ]);
      definirSolde(p);
      definirTransactions(liste);
      definirDemandes(reversements);
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="solde" taille={30} /> Mon solde</h1>
      {erreur && <p className="message-erreur mt-4">{erreur}</p>}
      {!solde ? <div className="mt-5"><EtatChargement nombre={2} variante="kpi" /></div> : (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <article className="rounded-2xl bg-encre p-6 text-white">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-white/70"><IconeCantine nom="valider" taille={15} /> Solde validé (disponible)</p>
              <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums">{formaterMonnaie(solde.solde_valide)}</p>
            </article>
            <article className="carte p-6">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-encre/60"><IconeCantine nom="attente" taille={15} /> Solde en attente</p>
              <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums">{formaterMonnaie(solde.solde_en_attente)}</p>
            </article>
          </div>
          <h2 className="mt-8 text-lg font-extrabold">Historique</h2>
          <div className="carte mt-3 divide-y divide-bord px-5">
            {transactions.length === 0 ? <p className="py-6 text-sm text-encre/60">Aucune transaction.</p> : transactions.map((t) => (
              <div className="flex flex-wrap items-center justify-between gap-2 py-3.5 text-sm" key={t.id}>
                <div><p className="font-semibold">{t.description}</p><p className="text-xs text-encre/55">{formaterDate(t.cree_le.slice(0, 10))} · {t.type_transaction}</p></div>
                <span className="font-mono font-bold tabular-nums">{formaterMonnaie(t.montant)}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <section className="carte space-y-3 p-5">
              <h2 className="font-extrabold">Recevoir et utiliser le solde</h2>
              <p className="text-sm leading-6 text-encre/65">Un paiement confirmé est crédité « en attente ». Après la remise et la validation du ticket, le montant passe dans le solde validé.</p>
            </section>
            <section className="carte space-y-3 p-5">
              <h2 className="font-extrabold">Demander un reversement</h2>
              <p className="text-sm leading-6 text-encre/65">La demande est envoyée à l’administration. Le solde n’est débité qu’après confirmation du versement externe. Vérifiez le téléphone de reversement dans votre compte.</p>
              <label className="champ">Montant en FCFA<input inputMode="numeric" min="1" onChange={(event) => definirMontantDemande(event.target.value)} placeholder="Ex. 5000" step="1" type="number" value={montantDemande} /></label>
              <button className="bouton-primaire w-full" disabled={enCours} onClick={() => void soumettreDemande()} type="button">{enCours ? "Envoi…" : "Envoyer la demande"}</button>
            </section>
          </div>
          <section className="carte mt-4 px-5">
            <h2 className="pt-5 font-extrabold">Demandes de reversement</h2>
            {demandes.length === 0 ? <p className="py-4 text-sm text-encre/60">Aucune demande envoyée.</p> : demandes.map((demande) => (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-bord py-3 text-sm" key={demande.id}>
                <span>{formaterMonnaie(demande.montant)} · {demande.numero_reception}</span>
                <span className="font-bold">{demande.statut}{demande.motif ? ` — ${demande.motif}` : ""}</span>
              </div>
            ))}
          </section>
        </>
      )}
    </Coquille>
  );
}
