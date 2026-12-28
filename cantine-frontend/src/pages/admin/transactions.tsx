import { FormEvent, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import {
  enregistrerReversement,
  listerDemandesReversementAdmin,
  listerPaiements,
  listerUtilisateurs,
  rembourserPaiement,
  telechargerExportPaiements,
  traiterDemandeReversementAdmin
} from "@/services/serviceAdmin";
import type { DemandeReversementAdmin } from "@/services/serviceAdmin";
import type { PaiementAdmin, Utilisateur } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function TransactionsAdmin() {
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [paiements, definirPaiements] = useState<PaiementAdmin[]>([]);
  const [dames, definirDames] = useState<Utilisateur[]>([]);
  const [demandes, definirDemandes] = useState<DemandeReversementAdmin[]>([]);
  const [personnelId, definirPersonnelId] = useState("");
  const [montant, definirMontant] = useState("");
  const [description, definirDescription] = useState("Reversement cantine");
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(true);

  async function charger() {
    const [listeP, listeD, listeDemandes] = await Promise.all([
      listerPaiements(),
      listerUtilisateurs("DAME_CANTINE"),
      listerDemandesReversementAdmin()
    ]);
    definirPaiements(listeP); definirDames(listeD); definirDemandes(listeDemandes);
    if (listeD[0] && !personnelId) definirPersonnelId(String(listeD[0].id));
  }
  useEffect(() => {
    void charger().catch((cause: unknown) => definirErreur(messageErreur(cause))).finally(() => definirChargement(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); definirErreur("");
    try { await enregistrerReversement({ personnel_id: Number(personnelId), montant: Number(montant), description }); definirMontant(""); notifier("Reversement enregistré", "succes"); }
    catch (cause) { definirErreur(messageErreur(cause)); }
  }
  async function rembourser(p: PaiementAdmin) {
    if (!window.confirm(`Rembourser ${formaterMonnaie(p.montant)} sur ${p.reference_operateur} ?`)) return;
    try { await rembourserPaiement(p.id); notifier("Remboursement effectué", "succes"); await charger(); }
    catch (cause) { definirErreur(messageErreur(cause)); }
  }
  async function exporter() {
    try { await telechargerExportPaiements(); notifier("Export CSV téléchargé", "info"); }
    catch (cause) { definirErreur(messageErreur(cause)); }
  }
  async function traiterDemande(demande: DemandeReversementAdmin, statut: "EFFECTUE" | "REFUSE") {
    if (statut === "EFFECTUE" && !window.confirm(`Confirmez-vous que ${formaterMonnaie(demande.montant)} a déjà été envoyé au ${demande.numero_reception} ? Le solde sera débité.`)) return;
    if (statut === "REFUSE" && !window.confirm("Refuser cette demande de reversement ?")) return;
    try {
      await traiterDemandeReversementAdmin(
        demande.id,
        statut,
        statut === "REFUSE" ? "Demande refusée par l’administration." : undefined
      );
      notifier(statut === "EFFECTUE" ? "Reversement confirmé et solde débité." : "Demande refusée.", "succes");
      await charger();
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  return (
    <Coquille>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="carte" taille={30} /> Finance & paiements</h1>
        <button className="bouton-contour !px-4 !py-2 text-xs" onClick={() => void exporter()} type="button"><IconeCantine nom="export" taille={16} /> Exporter CSV</button>
      </div>
      <section className="carte mt-5 p-5">
        <h2 className="flex items-center gap-2 font-bold"><IconeCantine nom="solde" taille={20} /> Enregistrer un reversement</h2>
        <form className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={(e) => void soumettre(e)}>
          <label className="champ">Cantine<select onChange={(e) => definirPersonnelId(e.target.value)} required value={personnelId}><option value="">Choisir…</option>{dames.map((d) => <option key={d.id} value={d.id}>{d.nom_complet}</option>)}</select></label>
          <label className="champ">Montant (FCFA)<input min="1" onChange={(e) => definirMontant(e.target.value)} required type="number" value={montant} /></label>
          <label className="champ">Description<input onChange={(e) => definirDescription(e.target.value)} required value={description} /></label>
          <button className="bouton-primaire sm:col-span-3" disabled={!dames.length} type="submit">Valider le reversement</button>
        </form>
        {erreur && <p className="message-erreur mt-3">{erreur}</p>}
      </section>
      <section className="mt-7">
        <h2 className="text-lg font-extrabold">Demandes de reversement ({demandes.length})</h2>
        <p className="mt-1 text-xs text-encre/60">Ne marquez une demande comme effectuée qu’après avoir réellement envoyé le paiement externe.</p>
        <div className="carte mt-3 divide-y divide-bord px-5">
          {demandes.length === 0 ? <p className="py-5 text-sm text-encre/60">Aucune demande.</p> : demandes.map((demande) => (
            <div className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm" key={demande.id}>
              <div>
                <p className="font-bold">{demande.nom_cantine || `Cantine #${demande.utilisateur_id}`} · {formaterMonnaie(demande.montant)} → {demande.numero_reception}</p>
                <p className="text-xs text-encre/55">{demande.nom_responsable || "Responsable"} · {new Date(demande.cree_le).toLocaleString("fr-FR")}</p>
                {demande.motif && <p className="text-xs text-corail">{demande.motif}</p>}
              </div>
              {demande.statut === "EN_ATTENTE" ? (
                <div className="flex gap-2">
                  <button className="bouton-basilic !px-3 !py-2 text-xs" onClick={() => void traiterDemande(demande, "EFFECTUE")} type="button">Confirmer envoyé</button>
                  <button className="bouton-contour !px-3 !py-2 text-xs text-corail" onClick={() => void traiterDemande(demande, "REFUSE")} type="button">Refuser</button>
                </div>
              ) : <span className="font-bold">{demande.statut}</span>}
            </div>
          ))}
        </div>
      </section>
      <h2 className="mt-8 text-lg font-extrabold">Paiements ({paiements.length})</h2>
      {chargement ? <div className="mt-3"><EtatChargement nombre={4} variante="liste" /></div> : (
        <div className="carte mt-3 divide-y divide-bord px-5">
          {paiements.length === 0 ? <p className="py-6 text-sm text-encre/60">Aucun paiement.</p> : paiements.map((p) => (
            <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm" key={p.id}>
              <div><p className="font-mono text-xs font-bold">{p.reference_operateur}</p><p className="text-xs text-encre/55">{p.operateur} · {p.statut_djamo ?? p.statut}</p></div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold tabular-nums">{formaterMonnaie(p.montant)}</span>
                {p.operateur === "DJAMO" && p.statut_djamo === "paid" && <button className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-corail hover:bg-rose-50" onClick={() => void rembourser(p)} type="button">Rembourser</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </Coquille>
  );
}
