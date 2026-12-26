import Link from "next/link";
import { useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { listerPaiements, listerUtilisateurs } from "@/services/serviceAdmin";
import { messageErreur } from "@/services/clientApi";
import type { Utilisateur } from "@/types";

interface PaiementResume {
  id: number;
  montant: string;
  statut: string;
  operateur: string;
}

export default function TableauDeBordAdmin() {
  const [utilisateurs, definirUtilisateurs] = useState<Utilisateur[]>([]);
  const [paiements, definirPaiements] = useState<PaiementResume[]>([]);
  const [erreur, definirErreur] = useState("");

  useEffect(() => {
    void Promise.all([listerUtilisateurs(), listerPaiements()])
      .then(([listeUtilisateurs, listePaiements]) => {
        definirUtilisateurs(listeUtilisateurs);
        definirPaiements(listePaiements);
      })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)));
  }, []);

  return (
    <Coquille>
      <p className="etiquette">Administration</p><h1 className="titre-page">Vue d&apos;ensemble</h1>
      {erreur && <p className="message-erreur mt-5">{erreur}</p>}
      {utilisateurs.length === 0 && !erreur ? <div className="mt-6"><EtatChargement /></div> : (
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          <Statistique titre="Comptes" valeur={String(utilisateurs.length)} />
          <Statistique titre="Étudiants actifs" valeur={String(utilisateurs.filter((u) => u.role === "ETUDIANT" && u.est_actif).length)} />
          <Statistique titre="Paiements enregistrés" valeur={String(paiements.length)} />
        </div>
      )}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <LinkAction href="/admin/utilisateurs" titre="Gérer les utilisateurs" />
        <LinkAction href="/admin/transactions" titre="Paiements et reversements" />
        <LinkAction href="/admin/parametres" titre="Configurer la réservation" />
      </div>
    </Coquille>
  );
}

function Statistique({ titre, valeur }: { titre: string; valeur: string }) {
  return <article className="rounded-3xl bg-white p-5"><p className="text-sm text-encre/55">{titre}</p><p className="mt-3 text-3xl font-black">{valeur}</p></article>;
}

function LinkAction({ href, titre }: { href: string; titre: string }) {
  return <Link className="rounded-3xl bg-white p-6 font-bold hover:text-feuille" href={href}>{titre} →</Link>;
}
