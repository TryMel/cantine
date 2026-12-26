import { FormEvent, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { clientApi, messageErreur } from "@/services/clientApi";
import { listerJournauxAudit, modifierEtatAchatsDirects, modifierHeureLimite, obtenirEtatAchatsDirects, obtenirHeureLimite } from "@/services/serviceAdmin";
import { listerCategories } from "@/services/servicePlat";
import type { Categorie, EntreeAudit } from "@/types";

export default function ParametresAdmin() {
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [heure, definirHeure] = useState("20:00");
  const [achatsDirectsActifs, definirAchatsDirectsActifs] = useState(true);
  const [categories, definirCategories] = useState<Categorie[]>([]);
  const [nouvelleCategorie, definirNouvelleCategorie] = useState("");
  const [audits, definirAudits] = useState<EntreeAudit[]>([]);
  const [erreur, definirErreur] = useState("");

  useEffect(() => {
    void Promise.all([obtenirHeureLimite(), listerCategories(), obtenirEtatAchatsDirects(), listerJournauxAudit()])
      .then(([h, cats, actifs, logs]) => { definirHeure(h); definirCategories(cats); definirAchatsDirectsActifs(actifs); definirAudits(logs); })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)));
  }, []);

  async function enregistrerHeure(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try { await modifierHeureLimite(heure); notifier("Heure limite mise à jour", "succes"); }
    catch (cause) { definirErreur(messageErreur(cause)); }
  }
  async function ajouterCategorie(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try { await clientApi.post("/api/v1/plats/categories", { nom: nouvelleCategorie }); definirNouvelleCategorie(""); definirCategories(await listerCategories()); notifier("Catégorie ajoutée", "succes"); }
    catch (cause) { definirErreur(messageErreur(cause)); }
  }
  async function basculerAchatsDirects(actif: boolean) {
    try { await modifierEtatAchatsDirects(actif); definirAchatsDirectsActifs(actif); notifier(actif ? "Achats directs activés" : "Achats directs en pause", "info"); }
    catch (cause) { definirErreur(messageErreur(cause)); }
  }

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="reglages" taille={30} /> Paramètres</h1>
      {erreur && <p className="message-erreur mt-4">{erreur}</p>}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="carte p-5">
          <h2 className="flex items-center gap-2 font-bold"><IconeCantine nom="horloge" taille={18} /> Heure limite J-1</h2>
          <p className="mt-1 text-xs text-encre/60">Fermeture des réservations pour le lendemain.</p>
          <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(e) => void enregistrerHeure(e)}>
            <label className="champ"><input onChange={(e) => definirHeure(e.target.value)} required type="time" value={heure} /></label>
            <button className="bouton-primaire" type="submit">Enregistrer</button>
          </form>
        </section>
        <section className="carte p-5">
          <h2 className="flex items-center gap-2 font-bold"><IconeCantine nom="eclair" taille={18} /> Achats directs du jour</h2>
          <p className="mt-1 text-xs text-encre/60">Autoriser ou suspendre les achats sur place.</p>
          <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
            <input checked={achatsDirectsActifs} className="h-4 w-4 accent-safran" onChange={(e) => void basculerAchatsDirects(e.target.checked)} type="checkbox" />
            Achats directs ouverts
          </label>
        </section>
        <section className="carte p-5 lg:col-span-2">
          <h2 className="flex items-center gap-2 font-bold"><IconeCantine nom="promo" taille={18} /> Catégories de plats</h2>
          <ul className="my-3 flex flex-wrap gap-2">{categories.map((c) => <li className="rounded-lg bg-sable px-3 py-1 text-xs font-semibold" key={c.id}>{c.nom}</li>)}</ul>
          <form className="flex flex-wrap gap-2.5" onSubmit={(e) => void ajouterCategorie(e)}>
            <input aria-label="Nouvelle catégorie" className="min-w-0 flex-1 rounded-xl border border-bord bg-white px-4 py-2.5 text-sm outline-none focus:border-safran" maxLength={100} onChange={(e) => definirNouvelleCategorie(e.target.value)} placeholder="Ex : Grillades" required value={nouvelleCategorie} />
            <button className="bouton-primaire" type="submit">Ajouter</button>
          </form>
        </section>
        <section className="carte p-5 lg:col-span-2">
          <h2 className="mb-3 flex items-center gap-2 font-bold"><IconeCantine nom="audit" taille={18} /> Journal d&apos;audit récent</h2>
          {audits.length === 0 ? <p className="text-sm text-encre/55">Aucune action enregistrée.</p> : (
            <div className="divide-y divide-bord text-xs">
              {audits.slice(0, 10).map((a) => (
                <div className="flex flex-wrap items-center justify-between gap-2 py-2.5" key={a.id}>
                  <span><strong>{a.action}</strong> — {a.details}</span>
                  <span className="text-encre/50">{a.utilisateur} · {a.cree_le.slice(0, 16).replace("T", " ")}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Coquille>
  );
}
