import Link from "next/link";
import { useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { listerFileAttente } from "@/services/serviceCommande";
import { listerMesPlats } from "@/services/servicePlat";
import { obtenirSolde } from "@/services/servicePortefeuille";
import { messageErreur } from "@/services/clientApi";
import type { Commande, Plat, SoldeCantine } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function TableauDeBordCantine() {
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [commandes, definirCommandes] = useState<Commande[]>([]);
  const [solde, definirSolde] = useState<SoldeCantine | null>(null);
  const [erreur, definirErreur] = useState("");

  useEffect(() => {
    void Promise.all([listerMesPlats(), listerFileAttente(), obtenirSolde()])
      .then(([listePlats, listeCommandes, portefeuille]) => {
        definirPlats(listePlats);
        definirCommandes(listeCommandes);
        definirSolde(portefeuille);
      })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)));
  }, []);

  return (
    <Coquille>
      <h1 className="titre-page">Bonjour, prêt pour le service ?</h1>
      {erreur && <p className="message-erreur mt-5">{erreur}</p>}
      {!solde ? <div className="mt-6"><EtatChargement /></div> : (
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          <CarteStatistique titre="Plats publiés" valeur={String(plats.length)} />
          <CarteStatistique titre="Commandes à servir" valeur={String(commandes.length)} />
          <CarteStatistique titre="Solde validé" valeur={formaterMonnaie(solde.solde_valide)} />
        </div>
      )}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <GestionPlats />
        <LienAction href="/cantine/validation" titre="Valider un ticket" icone="ticket" />
        <LienAction href="/cantine/liste-attente" titre="Liste d'attente" icone="commandes" />
        <LienAction href="/cantine/solde" titre="Consulter le solde" icone="solde" />
      </div>
    </Coquille>
  );
}

function CarteStatistique({ titre, valeur }: { titre: string; valeur: string }) {
  return <article className="rounded-3xl bg-white p-5"><p className="text-sm text-encre/55">{titre}</p><p className="mt-3 text-2xl font-black">{valeur}</p></article>;
}

type NomIconeAction = "plats" | "ticket" | "commandes" | "solde";

function IconeAction({ icone }: { icone: NomIconeAction }) {
  const icones = {
    plats: <><path d="M3 12h18a9 9 0 0 1-18 0Z" /><path d="M8 7V4m4 3V3m4 4V4" /></>,
    ticket: <><path d="M4 5h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V5Z" /><path d="M9 9h6m-6 4h6" /></>,
    commandes: <><rect height="17" rx="2" width="14" x="5" y="4" /><path d="M9 4V3h6v1m-6 5h6m-6 4h6m-6 4h4" /></>,
    solde: <><rect height="14" rx="2" width="18" x="3" y="6" /><path d="M3 10h18m-6 5h.01" /></>
  };

  return (
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-feuille/10 text-feuille">
      <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
        {icones[icone]}
      </svg>
    </span>
  );
}

function GestionPlats() {
  const actions = [
    { href: "/cantine/plats#formulaire-plat", titre: "Créer" },
    { href: "/cantine/plats#plats-publies", titre: "Consulter" },
    { href: "/cantine/plats#plats-publies", titre: "Modifier" },
    { href: "/cantine/plats#plats-publies", titre: "Supprimer" }
  ];

  return (
    <article className="rounded-3xl bg-white p-5">
      <div className="flex items-center gap-4">
        <IconeAction icone="plats" />
        <h2 className="font-bold">Mes plats</h2>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {actions.map((action) => (
          <Link className="rounded-xl border border-emerald-950/15 px-3 py-2 text-sm font-semibold transition hover:bg-emerald-50" href={action.href} key={action.titre}>
            {action.titre}
          </Link>
        ))}
      </div>
    </article>
  );
}

function LienAction({ href, titre, icone }: { href: string; titre: string; icone: NomIconeAction }) {
  return (
    <Link className="flex items-center gap-4 rounded-3xl bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md" href={href}>
      <IconeAction icone={icone} />
      <h2 className="font-bold">{titre}</h2>
    </Link>
  );
}
