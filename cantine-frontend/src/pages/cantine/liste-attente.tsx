import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { IconeCantine } from "@/composants/IconeCantine";
import { messageErreur } from "@/services/clientApi";
import { listerFileAttente, obtenirSyntheseCantine } from "@/services/serviceCommande";
import type { Commande, SyntheseCantine, TypeCommande } from "@/types";
import { formaterDate } from "@/utilitaires/aides/formatDate";

type Filtre = "TOUS" | TypeCommande;

export default function ListeAttenteCantine() {
  const [commandes, definirCommandes] = useState<Commande[]>([]);
  const [synthese, definirSynthese] = useState<SyntheseCantine | null>(null);
  const [filtre, definirFiltre] = useState<Filtre>("TOUS");
  const [recherche, definirRecherche] = useState("");
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(true);

  useEffect(() => {
    void Promise.all([listerFileAttente(), obtenirSyntheseCantine()])
      .then(([liste, syn]) => { definirCommandes(liste); definirSynthese(syn); })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)))
      .finally(() => definirChargement(false));
  }, []);

  const filtrees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return commandes.filter((c) => (filtre === "TOUS" || c.type_commande === filtre) && (!q || c.nom_etudiant.toLowerCase().includes(q) || (c.code_ticket ?? "").toLowerCase().includes(q) || (c.destinataire_nom ?? "").toLowerCase().includes(q)));
  }, [commandes, filtre, recherche]);

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="file" taille={30} /> File d&apos;attente payée</h1>
      {erreur && <p className="message-erreur mt-4">{erreur}</p>}
      {synthese && synthese.plats_a_preparer.length > 0 && (
        <section className="mt-5 rounded-2xl bg-encre p-5 text-white">
          <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300"><IconeCantine nom="cuisiniere" taille={16} /> À préparer</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {synthese.plats_a_preparer.map((p) => (
              <div className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-2.5 text-sm" key={p.plat_id}>
                <span>{p.nom_plat}</span><span className="font-mono font-bold text-amber-300">{p.total}×</span>
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <label className="relative min-w-[200px] flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"><IconeCantine nom="recherche" taille={16} /></span>
          <input className="w-full rounded-xl border border-bord bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-safran" onChange={(e) => definirRecherche(e.target.value)} placeholder="Nom, code ticket ou bénéficiaire…" type="search" value={recherche} />
        </label>
        <div className="inline-flex rounded-xl border border-bord bg-white p-1">
          <button className={`onglet ${filtre === "TOUS" ? "onglet-actif" : ""}`} onClick={() => definirFiltre("TOUS")} type="button">Tous</button>
          <button className={`onglet ${filtre === "RESERVATION_J1" ? "onglet-actif" : ""}`} onClick={() => definirFiltre("RESERVATION_J1")} type="button">J-1</button>
          <button className={`onglet ${filtre === "ACHAT_DIRECT_JOUR_J" ? "onglet-actif" : ""}`} onClick={() => definirFiltre("ACHAT_DIRECT_JOUR_J")} type="button">Jour J</button>
        </div>
      </div>
      {chargement ? <div className="mt-5"><EtatChargement nombre={4} variante="liste" /></div> : filtrees.length === 0 ? (
        <div className="carte mt-5 p-10 text-center text-sm text-encre/60">Aucune commande en attente.</div>
      ) : (
        <div className="mt-5 space-y-2.5">
          {filtrees.map((c) => (
            <article className="carte flex flex-wrap items-center justify-between gap-3 p-4" key={c.id}>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold">{c.nom_etudiant}</p>
                  <span className="rounded bg-sable px-2 py-0.5 font-mono text-xs font-bold">{c.code_ticket}</span>
                  {c.est_cadeau && <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900"><IconeCantine nom="cadeau" taille={13} /> Pour {c.destinataire_nom}</span>}
                </div>
                <p className="mt-1 text-xs text-encre/55">{formaterDate(c.date_service)} · {c.type_commande === "RESERVATION_J1" ? "Réservation J-1" : "Jour J"}</p>
                <p className="mt-1 text-sm">{c.articles.map((a) => `${a.quantite}× ${a.nom_plat}`).join(", ")}</p>
              </div>
              <Link className="bouton-contour !px-4 !py-2 text-xs" href={`/cantine/validation?code=${encodeURIComponent(c.code_ticket ?? "")}`}><IconeCantine nom="valider" taille={15} /> Servir</Link>
            </article>
          ))}
        </div>
      )}
    </Coquille>
  );
}
