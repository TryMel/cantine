import Link from "next/link";
import { useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { IconeCantine } from "@/composants/IconeCantine";
import { messageErreur } from "@/services/clientApi";
import { obtenirResumeAdmin } from "@/services/serviceAdmin";
import type { ResumeAdmin } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function TableauDeBordAdmin() {
  const [resume, definirResume] = useState<ResumeAdmin | null>(null);
  const [erreur, definirErreur] = useState("");
  useEffect(() => { void obtenirResumeAdmin().then(definirResume).catch((cause: unknown) => definirErreur(messageErreur(cause))); }, []);

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="stats" taille={30} /> Vue d&apos;ensemble</h1>
      {erreur && <p className="message-erreur mt-4">{erreur}</p>}
      {!resume ? <div className="mt-5"><EtatChargement nombre={3} variante="kpi" /></div> : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-2xl bg-encre p-5 text-white"><p className="flex items-center gap-1.5 text-xs text-white/70"><IconeCantine nom="carte" taille={15} /> Volume encaissé</p><p className="mt-2 font-mono text-2xl font-bold tabular-nums">{formaterMonnaie(resume.volume_paye)}</p></article>
          <article className="carte p-5"><p className="flex items-center gap-1.5 text-xs text-encre/60"><IconeCantine nom="ecole" taille={15} /> Établissements</p><p className="mt-2 font-mono text-2xl font-extrabold tabular-nums">{resume.nb_etablissements ?? 0}</p></article>
          <article className="carte p-5"><p className="flex items-center gap-1.5 text-xs text-encre/60"><IconeCantine nom="etudiant" taille={15} /> Étudiants actifs</p><p className="mt-2 font-mono text-2xl font-extrabold tabular-nums">{resume.nb_etudiants_actifs}</p></article>
          <article className="carte p-5"><p className="flex items-center gap-1.5 text-xs text-encre/60"><IconeCantine nom="valider" taille={15} /> Tickets servis</p><p className="mt-2 font-mono text-2xl font-extrabold tabular-nums">{resume.nb_commandes_servies}</p><p className="mt-1 text-[11px] text-encre/55">{resume.nb_commandes_attente} en attente</p></article>
        </div>
      )}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Link className="carte p-5 transition hover:border-safran/40" href="/admin/utilisateurs"><IconeCantine nom="ecole" taille={28} /><h2 className="mt-2 font-bold">Écoles & comptes</h2><p className="text-xs text-encre/60">Recensement idcantine & idetudiant</p></Link>
        <Link className="carte p-5 transition hover:border-safran/40" href="/admin/transactions"><IconeCantine nom="carte" taille={28} /><h2 className="mt-2 font-bold">Paiements & reversements</h2><p className="text-xs text-encre/60">Export CSV et remboursements</p></Link>
        <Link className="carte p-5 transition hover:border-safran/40" href="/admin/parametres"><IconeCantine nom="reglages" taille={28} /><h2 className="mt-2 font-bold">Paramètres & audit</h2><p className="text-xs text-encre/60">Heure limite J-1 et catégories</p></Link>
      </div>
    </Coquille>
  );
}
