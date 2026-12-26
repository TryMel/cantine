import { FormEvent, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { obtenirTicket, validerTicket } from "@/services/serviceCommande";
import { messageErreur } from "@/services/clientApi";
import type { Commande } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function ValidationTicketCantine() {
  const [code, definirCode] = useState("");
  const [commande, definirCommande] = useState<Commande | null>(null);
  const [erreur, definirErreur] = useState("");
  const [succes, definirSucces] = useState("");
  const [enCours, definirEnCours] = useState(false);

  async function rechercher(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    definirSucces("");
    definirEnCours(true);
    try {
      definirCommande(await obtenirTicket(code));
    } catch (cause) {
      definirCommande(null);
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  async function servir() {
    definirEnCours(true);
    definirErreur("");
    try {
      definirCommande(await validerTicket(code));
      definirSucces("Ticket validé. Le montant est transféré au solde validé.");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  return (
    <Coquille>
      <h1 className="titre-page">Valider un ticket</h1>
      <form className="mt-6 flex max-w-xl gap-3" onSubmit={(evenement) => void rechercher(evenement)}>
        <input aria-label="Code ticket" className="min-w-0 flex-1 rounded-xl border border-emerald-950/15 bg-white px-4 py-3 font-mono uppercase" onChange={(e) => definirCode(e.target.value.toUpperCase())} placeholder="CANT-XXXXXXX" required value={code} />
        <button className="bouton-primaire" disabled={enCours} type="submit">Vérifier</button>
      </form>
      {erreur && <p className="message-erreur mt-4 max-w-xl">{erreur}</p>}
      {succes && <p className="message-succes mt-4 max-w-xl">{succes}</p>}
      {commande && (
        <section className="mt-6 max-w-xl rounded-3xl bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-feuille">{commande.statut === "EN_ATTENTE" ? "Payé · À servir" : "Déjà servi"}</p>
          <h2 className="mt-3 font-mono text-2xl font-black">{commande.code_ticket}</h2>
          <p className="mt-2 text-sm text-encre/65">Étudiant : {commande.nom_etudiant}</p>
          <ul className="my-4 space-y-2">{commande.articles.map((article) => <li key={article.plat_id}>{article.quantite} × {article.nom_plat}</li>)}</ul>
          <p className="font-bold">Total : {formaterMonnaie(commande.montant_total)}</p>
          {commande.statut === "EN_ATTENTE" && <button className="bouton-primaire mt-5 w-full" disabled={enCours} onClick={() => void servir()}>Valider la remise du repas</button>}
        </section>
      )}
    </Coquille>
  );
}
