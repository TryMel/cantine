import { useRouter } from "next/router";
import { FormEvent, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import { listerHistoriqueValidations, obtenirTicket, validerTicket } from "@/services/serviceCommande";
import type { Commande } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function ValidationTicketCantine() {
  const routeur = useRouter();
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [code, definirCode] = useState("");
  const [commande, definirCommande] = useState<Commande | null>(null);
  const [historique, definirHistorique] = useState<Commande[]>([]);
  const [erreur, definirErreur] = useState("");
  const [succes, definirSucces] = useState("");
  const [enCours, definirEnCours] = useState(false);

  async function chargerHistorique() {
    try { definirHistorique(await listerHistoriqueValidations()); } catch { /* silencieux */ }
  }
  useEffect(() => { void chargerHistorique(); }, []);
  useEffect(() => {
    if (!routeur.isReady) return;
    const q = typeof routeur.query.code === "string" ? routeur.query.code.toUpperCase() : "";
    if (q) { definirCode(q); void verifierCode(q); }
  }, [routeur.isReady, routeur.query.code]);

  async function verifierCode(cible: string) {
    definirErreur(""); definirSucces(""); definirEnCours(true);
    try { definirCommande(await obtenirTicket(cible.trim().toUpperCase())); }
    catch (cause) { definirCommande(null); definirErreur(messageErreur(cause)); }
    finally { definirEnCours(false); }
  }
  async function rechercher(evenement: FormEvent<HTMLFormElement>) { evenement.preventDefault(); await verifierCode(code); }
  async function servir() {
    if (!commande?.code_ticket) return;
    definirEnCours(true); definirErreur("");
    try {
      const validee = await validerTicket(commande.code_ticket);
      definirCommande(validee); definirSucces("Ticket validé. Solde mis à jour !");
      notifier(`Repas remis (${validee.code_ticket})`, "succes");
      await chargerHistorique();
    } catch (cause) { definirErreur(messageErreur(cause)); }
    finally { definirEnCours(false); }
  }

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="valider" taille={30} /> Valider un ticket</h1>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <form className="carte flex flex-wrap gap-2.5 p-4" onSubmit={(e) => void rechercher(e)}>
            <input aria-label="Code ticket" autoFocus className="min-w-0 flex-1 rounded-xl border border-bord bg-creme px-4 py-3 font-mono text-lg font-bold uppercase tracking-wider outline-none focus:border-safran focus:bg-white" onChange={(e) => definirCode(e.target.value.toUpperCase())} placeholder="CANT-XXXXXXX" required value={code} />
            <button className="bouton-sombre" disabled={enCours} type="submit"><IconeCantine nom="recherche" taille={16} /> Vérifier</button>
          </form>
          {erreur && <p className="message-erreur">{erreur}</p>}
          {succes && <p className="message-succes">{succes}</p>}
          {commande && (
            <section className="carte overflow-hidden">
              <div className={`flex items-center gap-1.5 px-5 py-3 text-xs font-bold ${commande.statut === "EN_ATTENTE" ? "bg-basilic text-white" : "bg-sable text-encre"}`}>
                <IconeCantine nom={commande.statut === "EN_ATTENTE" ? "valider" : "attente"} taille={15} />
                {commande.statut === "EN_ATTENTE" ? "Payé · À servir" : "Déjà servi"} · <span className="font-mono">{commande.code_ticket}</span>
              </div>
              {commande.est_cadeau && (
                <div className="flex items-center gap-1.5 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs font-semibold text-amber-900">
                  <IconeCantine nom="cadeau" taille={15} />
                  <span>Cadeau pour <strong>{commande.destinataire_nom}</strong>{commande.destinataire_contact ? ` (${commande.destinataire_contact})` : ""}{commande.message_cadeau ? ` — « ${commande.message_cadeau} »` : ""}</span>
                </div>
              )}
              <div className="space-y-3 p-5">
                <p className="text-lg font-extrabold">{commande.nom_etudiant}</p>
                <ul className="space-y-1 text-sm">
                  {commande.articles.map((a) => <li className="flex justify-between" key={a.plat_id}><span><strong>{a.quantite}×</strong> {a.nom_plat}</span><span className="font-mono">{formaterMonnaie(Number(a.prix_unitaire) * a.quantite)}</span></li>)}
                </ul>
                <p className="border-t border-bord pt-3 font-mono text-lg font-bold">Total : {formaterMonnaie(commande.montant_total)}</p>
                {commande.statut === "EN_ATTENTE" && <button className="bouton-basilic w-full" disabled={enCours} onClick={() => void servir()} type="button"><IconeCantine nom="valider" taille={18} /> Valider la remise du repas</button>}
              </div>
            </section>
          )}
        </div>
        <aside className="carte h-fit p-5">
          <h2 className="mb-3 flex items-center gap-2 font-bold"><IconeCantine nom="horloge" taille={18} /> Dernières remises</h2>
          {historique.length === 0 ? <p className="text-sm text-encre/55">Aucun ticket validé.</p> : (
            <div className="divide-y divide-bord">
              {historique.slice(0, 8).map((item) => (
                <div className="flex items-center justify-between py-2.5 text-sm" key={item.id}>
                  <div><p className="font-semibold">{item.nom_etudiant}</p><p className="font-mono text-xs text-basilic">{item.code_ticket}</p></div>
                  <span className="font-mono text-xs font-bold tabular-nums">{formaterMonnaie(item.montant_total)}</span>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </Coquille>
  );
}
