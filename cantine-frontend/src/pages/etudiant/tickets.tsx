import { useEffect, useState } from "react";
import { useRouter } from "next/router";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { listerMesTickets } from "@/services/serviceCommande";
import { messageErreur } from "@/services/clientApi";
import type { Commande } from "@/types";
import { formaterDate } from "@/utilitaires/aides/formatDate";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function TicketsEtudiant() {
  const routeur = useRouter();
  const [tickets, definirTickets] = useState<Commande[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [erreur, definirErreur] = useState("");

  useEffect(() => {
    if (!routeur.isReady) return;
    void listerMesTickets()
      .then(definirTickets)
      .catch((cause: unknown) => definirErreur(messageErreur(cause)))
      .finally(() => definirChargement(false));
  }, [routeur.isReady]);

  const codeMisEnAvant = typeof routeur.query.code === "string" ? routeur.query.code : "";
  return (
    <Coquille>
      <p className="etiquette">À présenter au comptoir</p>
      <h1 className="titre-page">Mes tickets</h1>
      {chargement ? <div className="mt-6"><EtatChargement /></div> : erreur && tickets.length === 0 ? (
        <p className="message-erreur mt-6">{erreur}</p>
      ) : tickets.length === 0 ? (
        <p className="mt-6 rounded-3xl bg-white p-8 text-encre/60">Vous n&apos;avez pas encore de ticket.</p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {tickets.map((ticket) => (
            <article className={`rounded-3xl bg-white p-6 shadow-sm ${ticket.code_ticket === codeMisEnAvant ? "ring-2 ring-feuille" : ""}`} key={ticket.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="etiquette">{ticket.statut === "SERVI" ? "Repas servi" : "Ticket actif"}</span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold">{formaterDate(ticket.date_service)}</span>
              </div>
              {ticket.code_ticket ? (
                <p className="my-5 font-mono text-3xl font-black tracking-widest">{ticket.code_ticket}</p>
              ) : (
                <p className="my-5 text-sm font-semibold text-encre/60">Code ticket disponible après confirmation du paiement.</p>
              )}
              <ul className="space-y-1 text-sm text-encre/65">
                {ticket.articles.map((article) => <li key={article.plat_id}>{article.quantite} × {article.nom_plat}</li>)}
              </ul>
              <p className="mt-4 font-bold">{formaterMonnaie(ticket.montant_total)}</p>
            </article>
          ))}
        </div>
      )}
      <p className="mt-5 text-xs text-encre/50">Les derniers tickets sont conservés sur cet appareil pour consultation hors connexion. Déconnectez-vous sur un appareil partagé.</p>
    </Coquille>
  );
}
