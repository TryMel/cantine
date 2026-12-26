import { FormEvent, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { enregistrerReversement, listerPaiements, listerUtilisateurs } from "@/services/serviceAdmin";
import { messageErreur } from "@/services/clientApi";
import type { Utilisateur } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

interface PaiementResume {
  id: number;
  montant: string;
  statut: string;
  operateur: string;
  reference_operateur: string;
}

export default function TransactionsAdmin() {
  const [paiements, definirPaiements] = useState<PaiementResume[]>([]);
  const [dames, definirDames] = useState<Utilisateur[]>([]);
  const [personnelId, definirPersonnelId] = useState("");
  const [montant, definirMontant] = useState("");
  const [description, definirDescription] = useState("Reversement cantine");
  const [erreur, definirErreur] = useState("");
  const [succes, definirSucces] = useState("");
  const [chargement, definirChargement] = useState(true);

  useEffect(() => {
    void Promise.all([
      listerPaiements(),
      listerUtilisateurs("DAME_CANTINE")
    ]).then(([listePaiements, listeDames]) => {
      definirPaiements(listePaiements);
      definirDames(listeDames);
      if (listeDames[0]) definirPersonnelId(String(listeDames[0].id));
    }).catch((cause: unknown) => definirErreur(messageErreur(cause))).finally(() => definirChargement(false));
  }, []);

  async function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    definirSucces("");
    try {
      await enregistrerReversement({
        personnel_id: Number(personnelId),
        montant: Number(montant),
        description
      });
      definirSucces("Le reversement a été enregistré.");
      definirMontant("");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  return (
    <Coquille>
      <p className="etiquette">Finance</p><h1 className="titre-page">Transactions</h1>
      <section className="mt-6 rounded-3xl bg-white p-6">
        <h2 className="text-xl font-bold">Enregistrer un reversement</h2>
        <form className="mt-4 grid gap-4 sm:grid-cols-3" onSubmit={(evenement) => void soumettre(evenement)}>
          <label className="champ">Compte cantine<select onChange={(e) => definirPersonnelId(e.target.value)} required value={personnelId}><option value="">Choisir…</option>{dames.map((dame) => <option key={dame.id} value={dame.id}>{dame.nom_complet}</option>)}</select></label>
          <label className="champ">Montant<input min="1" onChange={(e) => definirMontant(e.target.value)} required type="number" value={montant} /></label>
          <label className="champ">Description<input onChange={(e) => definirDescription(e.target.value)} required value={description} /></label>
          <button className="bouton-primaire sm:col-span-3" disabled={!dames.length} type="submit">Enregistrer le reversement</button>
        </form>
        {erreur && <p className="message-erreur mt-4">{erreur}</p>}
        {succes && <p className="message-succes mt-4">{succes}</p>}
      </section>
      <h2 className="mt-9 text-xl font-bold">Paiements étudiants</h2>
      {chargement ? <div className="mt-4"><EtatChargement /></div> : (
        <div className="mt-4 divide-y divide-emerald-950/10 rounded-3xl bg-white px-5">
          {paiements.map((paiement) => (
            <div className="flex flex-wrap justify-between gap-3 py-4" key={paiement.id}>
              <div><p className="font-mono text-sm">{paiement.reference_operateur}</p><p className="text-xs text-encre/55">{paiement.operateur} · {paiement.statut}</p></div>
              <span className="font-bold">{formaterMonnaie(paiement.montant)}</span>
            </div>
          ))}
          {paiements.length === 0 && <p className="py-5 text-sm text-encre/60">Aucun paiement.</p>}
        </div>
      )}
    </Coquille>
  );
}
