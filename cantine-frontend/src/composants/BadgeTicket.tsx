import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";

import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import type { Commande } from "@/types";
import { formaterDate } from "@/utilitaires/aides/formatDate";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

interface Proprietes {
  ticket: Commande;
  misEnAvant?: boolean;
}

export function BadgeTicket({ ticket, misEnAvant = false }: Proprietes) {
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const [copie, definirCopie] = useState(false);
  const servi = ticket.statut === "SERVI";
  const annule = ticket.statut === "ANNULE";

  async function copierCode() {
    if (!ticket.code_ticket) return;
    try {
      await navigator.clipboard.writeText(ticket.code_ticket);
      definirCopie(true);
      notifier("Code copié !", "info");
      window.setTimeout(() => definirCopie(false), 1600);
    } catch {
      notifier("Copie impossible.", "erreur");
    }
  }

  return (
    <article className={`carte overflow-hidden ${misEnAvant ? "border-safran ring-2 ring-safran/25" : ""}`}>
      <div
        className={`flex items-center justify-between px-4 py-2.5 text-xs font-bold ${
          servi ? "bg-emerald-50 text-basilic" : annule ? "bg-rose-50 text-corail" : "bg-encre text-white"
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <IconeCantine nom={servi ? "valider" : annule ? "annuler" : "ticket"} taille={16} />
          {servi ? "Repas servi" : annule ? "Annulé" : "Ticket prêt"}
        </span>
        <span className="opacity-80">
          {ticket.type_commande === "RESERVATION_J1" ? "Demain (J-1)" : "Aujourd'hui"}
        </span>
      </div>

      {ticket.est_cadeau && (
        <div className="flex items-center gap-1.5 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900">
          <IconeCantine nom="cadeau" taille={15} />
          <span>
            {ticket.destinataire_id === utilisateur?.id
              ? <>Offert par <strong>{ticket.nom_etudiant}</strong></>
              : <>Offert à <strong>{ticket.destinataire_nom}</strong></>}
            {ticket.destinataire_id !== utilisateur?.id && ticket.destinataire_contact ? ` (${ticket.destinataire_contact})` : ""}
            {ticket.message_cadeau ? ` — « ${ticket.message_cadeau} »` : ""}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between gap-4 border-b border-dashed border-bord p-5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-encre/50">
            Code comptoir
          </p>
          {ticket.code_ticket ? (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <p className="font-mono text-2xl font-bold tracking-wider text-encre">
                {ticket.code_ticket}
              </p>
              <button
                className="inline-flex items-center gap-1 rounded-lg border border-bord px-2.5 py-1 text-xs font-semibold hover:bg-sable"
                onClick={() => void copierCode()}
                type="button"
              >
                <IconeCantine nom={copie ? "valider" : "copier"} taille={14} />
                {copie ? "Copié" : "Copier"}
              </button>
            </div>
          ) : (
            <p className="mt-1 text-sm text-encre/60">Confirmation en cours…</p>
          )}
          <p className="mt-1.5 text-xs text-encre/55">
            Pour le {formaterDate(ticket.date_service)}
          </p>
        </div>

        {ticket.code_ticket && !annule && (
          <div className="shrink-0 rounded-xl border border-bord bg-white p-2">
            <QRCodeSVG
              fgColor={servi ? "#1F7A4C" : "#1F1A17"}
              level="M"
              size={72}
              value={ticket.code_ticket}
            />
          </div>
        )}
      </div>

      <div className="flex items-end justify-between gap-4 px-5 py-3.5 text-sm">
        <ul className="space-y-0.5 text-encre/75">
          {ticket.articles.map((a) => (
            <li key={a.plat_id}>
              <strong>{a.quantite}×</strong> {a.nom_plat}
            </li>
          ))}
        </ul>
        <div className="text-right">
          {Number(ticket.remise_parrainage ?? 0) > 0 && (
            <p className="text-[11px] font-semibold text-basilic">
              Bonus -{formaterMonnaie(ticket.remise_parrainage ?? 0)}
            </p>
          )}
          <p className="font-mono font-bold tabular-nums">{formaterMonnaie(ticket.montant_total)}</p>
        </div>
      </div>
    </article>
  );
}
