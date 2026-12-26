import { useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { listerFileAttente } from "@/services/serviceCommande";
import { messageErreur } from "@/services/clientApi";
import type { Commande } from "@/types";
import { formaterDate } from "@/utilitaires/aides/formatDate";

export default function ListeAttenteCantine() {
  const [commandes, definirCommandes] = useState<Commande[]>([]);
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(true);

  useEffect(() => {
    void listerFileAttente()
      .then(definirCommandes)
      .catch((cause: unknown) => definirErreur(messageErreur(cause)))
      .finally(() => definirChargement(false));
  }, []);

  return (
    <Coquille>
      <h1 className="titre-page">Commandes payées</h1>
      {erreur && <p className="message-erreur mt-5">{erreur}</p>}
      {chargement ? <div className="mt-6"><EtatChargement /></div> : commandes.length === 0 ? (
        <p className="mt-6 rounded-3xl bg-white p-8 text-encre/60">Aucune commande en attente.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {commandes.map((commande) => (
            <article className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5" key={commande.id}>
              <div><p className="font-semibold">{commande.nom_etudiant} · <span className="font-mono">{commande.code_ticket}</span></p><p className="mt-1 text-sm text-encre/60">{formaterDate(commande.date_service)} · {commande.type_commande === "RESERVATION_J1" ? "Réservation" : "Achat direct"}</p><p className="mt-2 text-sm">{commande.articles.map((article) => `${article.quantite} × ${article.nom_plat}`).join(", ")}</p></div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">À servir</span>
            </article>
          ))}
        </div>
      )}
    </Coquille>
  );
}
