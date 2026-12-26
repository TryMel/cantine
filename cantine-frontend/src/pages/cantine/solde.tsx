import { useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { listerTransactions, obtenirSolde } from "@/services/servicePortefeuille";
import { messageErreur } from "@/services/clientApi";
import type { SoldeCantine, TransactionPortefeuille } from "@/types";
import { formaterDate } from "@/utilitaires/aides/formatDate";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function SoldeCantine() {
  const [solde, definirSolde] = useState<SoldeCantine | null>(null);
  const [transactions, definirTransactions] = useState<TransactionPortefeuille[]>([]);
  const [erreur, definirErreur] = useState("");
  useEffect(() => {
    void Promise.all([obtenirSolde(), listerTransactions()])
      .then(([portefeuille, liste]) => { definirSolde(portefeuille); definirTransactions(liste); })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)));
  }, []);

  return (
    <Coquille>
      <h1 className="titre-page">Mon solde</h1>
      {erreur && <p className="message-erreur mt-5">{erreur}</p>}
      {!solde ? <div className="mt-6"><EtatChargement /></div> : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <article className="rounded-3xl bg-encre p-6 text-white"><p className="text-sm text-white/65">Solde validé</p><p className="mt-3 text-3xl font-black">{formaterMonnaie(solde.solde_valide)}</p></article>
            <article className="rounded-3xl bg-white p-6"><p className="text-sm text-encre/60">Solde en attente</p><p className="mt-3 text-3xl font-black">{formaterMonnaie(solde.solde_en_attente)}</p></article>
          </div>
          <h2 className="mt-9 text-xl font-bold">Historique récent</h2>
          <div className="mt-4 divide-y divide-emerald-950/10 rounded-3xl bg-white px-5">
            {transactions.length === 0 ? <p className="py-5 text-sm text-encre/60">Aucune transaction.</p> : transactions.map((transaction) => (
              <div className="flex flex-wrap justify-between gap-3 py-4" key={transaction.id}>
                <div><p className="font-semibold">{transaction.description}</p><p className="mt-1 text-xs text-encre/55">{formaterDate(transaction.cree_le.slice(0, 10))} · {transaction.type_transaction}</p></div>
                <span className="font-bold">{formaterMonnaie(transaction.montant)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </Coquille>
  );
}
