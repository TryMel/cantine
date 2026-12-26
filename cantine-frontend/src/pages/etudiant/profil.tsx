import Image from "next/image";
import { useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { obtenirParrainage } from "@/services/serviceAuth";
import type { InfosParrainage } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function ProfilEtudiant() {
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [parrainage, definirParrainage] = useState<InfosParrainage | null>(null);

  useEffect(() => { void obtenirParrainage().then(definirParrainage).catch(() => {}); }, []);

  const photo = utilisateur?.photo_url ? `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}${utilisateur.photo_url}` : null;

  async function copierCode() {
    if (!parrainage?.code_parrainage) return;
    try { await navigator.clipboard.writeText(parrainage.code_parrainage); notifier("Code de parrainage copié !", "succes"); }
    catch { notifier("Copie impossible.", "erreur"); }
  }

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="profil" taille={30} /> Mon profil</h1>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="carte p-6">
          <div className="flex items-center gap-4">
            {photo ? (
              <Image alt={utilisateur?.nom_complet ?? "Profil"} className="h-16 w-16 rounded-full border border-bord object-cover" height={64} src={photo} unoptimized width={64} />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sable"><IconeCantine nom="etudiant" taille={34} /></div>
            )}
            <div>
              <h2 className="text-lg font-extrabold">{utilisateur?.nom_complet}</h2>
              <p className="font-mono text-xs text-encre/60">{utilisateur?.matricule_etudiant || "Sans matricule"}</p>
            </div>
          </div>
          <dl className="mt-5 space-y-3 border-t border-bord pt-4 text-sm">
            <div className="flex justify-between"><dt className="inline-flex items-center gap-1.5 text-encre/55"><IconeCantine nom="telephone" taille={16} /> Téléphone</dt><dd className="font-semibold">{utilisateur?.telephone || "Non renseigné"}</dd></div>
            <div className="flex justify-between"><dt className="inline-flex items-center gap-1.5 text-encre/55"><IconeCantine nom="email" taille={16} /> Email</dt><dd className="font-semibold">{utilisateur?.email}</dd></div>
          </dl>
        </section>

        <section className="carte p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><IconeCantine nom="parrainage" taille={22} /> Parrainage</h2>
          <p className="mt-1 text-sm text-encre/65">Gagnez <strong>200 FCFA</strong> par ami inscrit (100 FCFA pour lui).</p>
          {parrainage ? (
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-safran bg-creme px-4 py-3">
                <span className="font-mono text-lg font-bold tracking-wider text-safran">{parrainage.code_parrainage}</span>
                <button className="bouton-contour !px-3 !py-1.5 text-xs" onClick={() => void copierCode()} type="button"><IconeCantine nom="copier" taille={14} /> Copier</button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-sable p-3"><p className="font-mono text-xl font-extrabold text-basilic tabular-nums">{formaterMonnaie(parrainage.bonus_parrainage)}</p><p className="text-xs text-encre/60">Bonus dispo</p></div>
                <div className="rounded-xl bg-sable p-3"><p className="font-mono text-xl font-extrabold tabular-nums">{parrainage.nb_filleuls}</p><p className="text-xs text-encre/60">Ami(s) parrainé(s)</p></div>
              </div>
              {parrainage.filleuls.length > 0 && (
                <ul className="space-y-1 border-t border-bord pt-3 text-xs text-encre/70">
                  {parrainage.filleuls.slice(0, 5).map((f, i) => (
                    <li className="flex items-center justify-between" key={i}>
                      <span className="inline-flex items-center gap-1.5"><IconeCantine nom="profil" taille={14} /> {f.nom}</span>
                      <span>{f.cree_le.slice(0, 10)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="mt-4 text-sm text-encre/50">Chargement…</p>
          )}
        </section>
      </div>
    </Coquille>
  );
}
