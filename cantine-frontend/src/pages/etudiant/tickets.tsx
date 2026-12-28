import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";

import { BadgeTicket } from "@/composants/BadgeTicket";
import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { IconeCantine } from "@/composants/IconeCantine";
import { messageErreur } from "@/services/clientApi";
import { listerMesTickets } from "@/services/serviceCommande";
import { modifierMonCompte, obtenirMonCompte } from "@/services/serviceCompte";
import type { Commande } from "@/types";

type Filtre = "ACTIFS" | "CADEAUX" | "HISTORIQUE";

export default function TicketsEtudiant() {
  const routeur = useRouter();
  const [tickets, definirTickets] = useState<Commande[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [erreur, definirErreur] = useState("");
  const [onglet, definirOnglet] = useState<Filtre>("ACTIFS");
  const [alias, definirAlias] = useState("");
  const [aliasEnCours, definirAliasEnCours] = useState(false);
  const [confirmationAlias, definirConfirmationAlias] = useState("");

  useEffect(() => {
    if (!routeur.isReady) return;
    void listerMesTickets()
      .then(definirTickets)
      .catch((cause: unknown) => definirErreur(messageErreur(cause)))
      .finally(() => definirChargement(false));
    void obtenirMonCompte()
      .then((compte) => definirAlias(compte.profil_etudiant?.alias_recuperation ?? ""))
      .catch((cause: unknown) => definirErreur(messageErreur(cause)));
  }, [routeur.isReady]);

  async function enregistrerAlias(): Promise<void> {
    const aliasNormalise = alias.trim().toUpperCase();
    if (!/^[A-Z0-9._-]{3,30}$/.test(aliasNormalise)) {
      definirErreur("L’alias doit contenir 3 à 30 lettres, chiffres, points, tirets ou tirets bas.");
      return;
    }
    definirErreur("");
    definirConfirmationAlias("");
    definirAliasEnCours(true);
    try {
      const compte = await modifierMonCompte({
        profil_etudiant: { alias_recuperation: aliasNormalise }
      });
      definirAlias(compte.profil_etudiant?.alias_recuperation ?? aliasNormalise);
      definirConfirmationAlias("Alias enregistré. Le ticket apparaîtra ici après confirmation du paiement.");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirAliasEnCours(false);
    }
  }

  const codeMisEnAvant = typeof routeur.query.code === "string" ? routeur.query.code : "";
  const listes = useMemo(() => ({
    actifs: tickets.filter((t) => t.statut === "EN_ATTENTE" || t.statut === "ATTENTE_PAIEMENT"),
    cadeaux: tickets.filter((t) => t.est_cadeau),
    historique: tickets.filter((t) => t.statut === "SERVI" || t.statut === "ANNULE")
  }), [tickets]);

  const affiches = onglet === "ACTIFS" ? listes.actifs : onglet === "CADEAUX" ? listes.cadeaux : listes.historique;

  return (
    <Coquille>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="ticket" taille={30} /> Mes tickets</h1>
        <div className="inline-flex flex-wrap rounded-xl border border-bord bg-white p-1">
          <button className={`onglet ${onglet === "ACTIFS" ? "onglet-actif" : ""}`} onClick={() => definirOnglet("ACTIFS")} type="button">Actifs ({listes.actifs.length})</button>
          <button className={`onglet ${onglet === "CADEAUX" ? "onglet-actif" : ""}`} onClick={() => definirOnglet("CADEAUX")} type="button"><IconeCantine nom="cadeau" taille={15} /> Offerts ({listes.cadeaux.length})</button>
          <button className={`onglet ${onglet === "HISTORIQUE" ? "onglet-actif" : ""}`} onClick={() => definirOnglet("HISTORIQUE")} type="button">Passés ({listes.historique.length})</button>
        </div>
      </div>

      <section className="carte mb-5 grid gap-3 p-5 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <h2 className="font-extrabold">Recevoir un ticket offert</h2>
          <p className="mt-1 text-sm text-encre/65">Créez un alias unique et communiquez-le au payeur. Le ticket sera visible ici une fois le paiement confirmé.</p>
          <label className="champ mt-3 block">Mon alias de réception
            <input autoCapitalize="characters" maxLength={30} onChange={(e) => definirAlias(e.target.value.toUpperCase())} placeholder="Ex. AWA2026" value={alias} />
          </label>
          {confirmationAlias ? <p className="message-succes mt-2">{confirmationAlias}</p> : null}
        </div>
        <button className="bouton-contour" disabled={aliasEnCours} onClick={() => void enregistrerAlias()} type="button">
          {aliasEnCours ? "Enregistrement…" : "Enregistrer mon alias"}
        </button>
      </section>

      {chargement ? <EtatChargement nombre={2} variante="cartes" /> : erreur && tickets.length === 0 ? (
        <p className="message-erreur">{erreur}</p>
      ) : affiches.length === 0 ? (
        <div className="carte flex flex-col items-center gap-3 p-10 text-center text-sm text-encre/60">
          <IconeCantine nom="ticket" taille={44} />
          Aucun ticket ici pour l&apos;instant.
          <Link className="bouton-primaire" href="/etudiant/menu">Voir le menu</Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {affiches.map((ticket) => <BadgeTicket key={ticket.id} misEnAvant={ticket.code_ticket === codeMisEnAvant} ticket={ticket} />)}
        </div>
      )}

      <p className="mt-5 flex items-center gap-1.5 text-xs text-encre/55">
        <IconeCantine nom="horsligne" taille={15} /> Vos derniers tickets restent lisibles hors connexion sur cet appareil.
      </p>
    </Coquille>
  );
}
