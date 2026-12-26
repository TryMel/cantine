import { useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { IconeCantine } from "@/composants/IconeCantine";
import { messageErreur } from "@/services/clientApi";
import { listerTransactions, obtenirSolde } from "@/services/servicePortefeuille";
import type { SoldeCantine, TransactionPortefeuille } from "@/types";
import { formaterDate } from "@/utilitaires/aides/formatDate";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function SoldeCantine() {
  const [solde, definirSolde] = useState<SoldeCantine | null>(null);
  const [transactions, definirTransactions] = useState<TransactionPortefeuille[]>([]);
  const [erreur, definirErreur] = useState("");

  useEffect(() => {
    void Promise.all([obtenirSolde(), listerTransactions()])
      .then(([p, liste]) => { definirSolde(p); definirTransactions(liste); })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)));
  }, []);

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
        </>
      )}
    </Coquille>
  );
}
