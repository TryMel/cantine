import Link from "next/link";
import { useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { obtenirSyntheseCantine } from "@/services/serviceCommande";
import { listerMesPlats } from "@/services/servicePlat";
import { obtenirSolde } from "@/services/servicePortefeuille";
import type { Plat, SoldeCantine, SyntheseCantine } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function TableauDeBordCantine() {
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [synthese, definirSynthese] = useState<SyntheseCantine | null>(null);
  const [solde, definirSolde] = useState<SoldeCantine | null>(null);
  const [erreur, definirErreur] = useState("");

  useEffect(() => {
    void Promise.all([listerMesPlats(), obtenirSyntheseCantine(), obtenirSolde()])
      .then(([listePlats, syn, portefeuille]) => { definirPlats(listePlats); definirSynthese(syn); definirSolde(portefeuille); })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)));
  }, []);

  const liens: { href: string; icone: NomIcone; titre: string; desc: string }[] = [
    { href: "/cantine/plats", icone: "plat", titre: "Mes plats & promos", desc: "Publier, ajuster le stock, appliquer -10% à -30%" },
    { href: "/cantine/validation", icone: "valider", titre: "Valider un ticket", desc: "Saisir le code pour remettre le repas" },
    { href: "/cantine/liste-attente", icone: "file", titre: "File d'attente", desc: "Voir les commandes payées et cadeaux" },
    { href: "/cantine/solde", icone: "solde", titre: "Solde & historique", desc: "Validé, en attente et reversements" }
  ];

  return (
    <Coquille>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="cuisiniere" taille={30} /> Bonjour {utilisateur?.nom_complet?.split(" ")[0] ?? ""}</h1>
          {utilisateur?.code_cantine && (
            <p className="mt-1 text-xs font-semibold text-encre/60">Code cantine marchand : <span className="font-mono font-bold text-encre">{utilisateur.code_cantine}</span></p>
          )}
        </div>
        <Link className="bouton-primaire" href="/cantine/validation"><IconeCantine nom="valider" taille={18} /> Valider un ticket</Link>
      </div>
      {erreur && <p className="message-erreur mb-5">{erreur}</p>}
      {!solde || !synthese ? <EtatChargement nombre={3} variante="kpi" /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <article className="rounded-2xl bg-encre p-5 text-white">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-white/70"><IconeCantine nom="solde" taille={16} /> Solde validé</p>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums">{formaterMonnaie(solde.solde_valide)}</p>
              <p className="mt-1 text-[11px] text-amber-300">En attente : {formaterMonnaie(solde.solde_en_attente)}</p>
            </article>
            <article className="carte p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-encre/60"><IconeCantine nom="attente" taille={16} /> À servir</p>
              <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums">{synthese.total_en_attente}</p>
              <p className="mt-1 text-[11px] text-encre/55">{synthese.reservations_j1} J-1 · {synthese.achats_jour_j} Jour J</p>
            </article>
            <article className="carte p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-encre/60"><IconeCantine nom="valider" taille={16} /> Servis aujourd&apos;hui</p>
              <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums">{synthese.servies_aujourd_hui}</p>
              <p className="mt-1 text-[11px] text-basilic">Recette : {formaterMonnaie(synthese.recette_jour)}</p>
            </article>
            <article className="carte p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-encre/60"><IconeCantine nom="plat" taille={16} /> Plats publiés</p>
              <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums">{plats.length}</p>
              <p className="mt-1 text-[11px] text-encre/55">{plats.filter((p) => (p.reduction_pourcent ?? 0) > 0).length} en promo</p>
            </article>
          </div>
          {synthese.plats_a_preparer.length > 0 && (
            <section className="carte mt-5 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-bold"><IconeCantine nom="cuisiniere" taille={20} /> À préparer (payés)</h2>
                <Link className="text-xs font-semibold text-safran hover:underline" href="/cantine/liste-attente">Voir la file →</Link>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {synthese.plats_a_preparer.map((p) => (
                  <div className="flex items-center justify-between rounded-xl bg-creme px-3.5 py-2.5 text-sm" key={p.plat_id}>
                    <span className="font-semibold">{p.nom_plat}</span>
                    <span className="font-mono font-bold text-safran">{p.total}×</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {liens.map((lien) => (
          <Link className="carte flex items-center gap-4 p-5 transition hover:border-safran/40" href={lien.href} key={lien.href}>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sable"><IconeCantine nom={lien.icone} taille={28} /></div>
            <div><h2 className="font-bold">{lien.titre}</h2><p className="text-xs text-encre/60">{lien.desc}</p></div>
          </Link>
        ))}
      </div>
    </Coquille>
  );
}
