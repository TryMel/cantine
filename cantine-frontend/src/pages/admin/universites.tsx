import { FormEvent, useCallback, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import {
  ajouterCampusUniversite,
  creerUniversite,
  listerUniversitesAdmin,
  modifierStatutUniversite,
  modifierUniversite,
  obtenirStatistiquesUniversite
} from "@/services/serviceAdmin";
import type { StatistiquesUniversite, UniversiteAdmin } from "@/types";

type ChampsUniversite = Pick<UniversiteAdmin, "code_universite" | "sigle" | "nom_complet" | "ville"> & {
  type_etablissement: string;
};
const champsVides: ChampsUniversite = { code_universite: "", sigle: "", nom_complet: "", ville: "", type_etablissement: "" };

function universiteActive(statut: string): boolean {
  return ["ACTIF", "ACTIVE", "ACTIVÉ"].includes(statut.toLocaleUpperCase("fr"));
}

export default function GestionUniversites() {
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [universites, definirUniversites] = useState<UniversiteAdmin[]>([]);
  const [recherche, definirRecherche] = useState("");
  const [ville, definirVille] = useState("");
  const [typeEtablissement, definirTypeEtablissement] = useState("");
  const [statut, definirStatut] = useState("");
  const [formulaire, definirFormulaire] = useState<ChampsUniversite>(champsVides);
  const [editionId, definirEditionId] = useState<number | null>(null);
  const [campusNouveau, definirCampusNouveau] = useState<Record<number, string>>({});
  const [statistiques, definirStatistiques] = useState<Record<number, StatistiquesUniversite>>({});
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(true);
  const [enCours, definirEnCours] = useState(false);

  const actualiser = useCallback(async () => {
    definirErreur("");
    const liste = await listerUniversitesAdmin({
      recherche: recherche.trim() || undefined,
      ville: ville.trim() || undefined,
      type_etablissement: typeEtablissement || undefined,
      statut: statut || undefined
    });
    definirUniversites(liste);
  }, [recherche, ville, typeEtablissement, statut]);

  useEffect(() => {
    const temporisateur = window.setTimeout(() => {
      void actualiser().catch((cause: unknown) => definirErreur(messageErreur(cause))).finally(() => definirChargement(false));
    }, recherche ? 250 : 0);
    return () => window.clearTimeout(temporisateur);
  }, [actualiser, recherche]);

  function modifierChamp(champ: keyof ChampsUniversite, valeur: string) {
    definirFormulaire((courant) => ({ ...courant, [champ]: valeur }));
  }

  function commencerEdition(universite: UniversiteAdmin) {
    definirEditionId(universite.id_universite);
    definirFormulaire({
      code_universite: universite.code_universite,
      sigle: universite.sigle,
      nom_complet: universite.nom_complet,
      ville: universite.ville,
      type_etablissement: universite.type_etablissement ?? ""
    });
  }

  async function enregistrer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    definirEnCours(true);
    try {
      if (editionId === null) {
        await creerUniversite(formulaire);
        notifier("Université créée.", "succes");
      } else {
        await modifierUniversite(editionId, formulaire);
        notifier("Université modifiée.", "succes");
      }
      definirFormulaire(champsVides);
      definirEditionId(null);
      await actualiser();
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  async function basculerStatut(universite: UniversiteAdmin) {
    try {
      await modifierStatutUniversite(universite.id_universite, universiteActive(universite.statut) ? "INACTIF" : "ACTIF");
      notifier(universiteActive(universite.statut) ? "Université désactivée." : "Université activée.", "info");
      await actualiser();
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function ajouterCampus(universite: UniversiteAdmin) {
    const nomCampus = (campusNouveau[universite.id_universite] ?? "").trim();
    if (!nomCampus) return;
    try {
      await ajouterCampusUniversite(universite.id_universite, nomCampus);
      definirCampusNouveau((courant) => ({ ...courant, [universite.id_universite]: "" }));
      notifier("Campus ajouté.", "succes");
      await actualiser();
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function chargerStatistiques(id: number) {
    try {
      const resultat = await obtenirStatistiquesUniversite(id);
      definirStatistiques((courant) => ({ ...courant, [id]: resultat }));
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="ecole" taille={30} /> Universités</h1>
      {erreur && <p className="message-erreur mt-4" role="alert">{erreur}</p>}

      <section className="carte mt-5 p-5">
        <h2 className="font-extrabold">{editionId === null ? "Créer une université" : "Modifier une université"}</h2>
        <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => void enregistrer(e)}>
          <label className="champ">Nom complet<input onChange={(e) => modifierChamp("nom_complet", e.target.value)} required value={formulaire.nom_complet} /></label>
          <label className="champ">Sigle<input onChange={(e) => modifierChamp("sigle", e.target.value.toUpperCase())} required value={formulaire.sigle} /></label>
          <label className="champ">Code université<input onChange={(e) => modifierChamp("code_universite", e.target.value.toUpperCase())} required value={formulaire.code_universite} /></label>
          <label className="champ">Ville<input onChange={(e) => modifierChamp("ville", e.target.value)} required value={formulaire.ville} /></label>
          <label className="champ sm:col-span-2">Type d’établissement<input onChange={(e) => modifierChamp("type_etablissement", e.target.value)} placeholder="Université, institut, grande école…" value={formulaire.type_etablissement} /></label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button className="bouton-primaire" disabled={enCours} type="submit">{enCours ? "Enregistrement…" : editionId === null ? "Créer l’université" : "Enregistrer les modifications"}</button>
            {editionId !== null && <button className="bouton-contour" onClick={() => { definirEditionId(null); definirFormulaire(champsVides); }} type="button">Annuler</button>}
          </div>
        </form>
      </section>

      <section className="mt-7">
        <h2 className="text-lg font-extrabold">Universités enregistrées ({universites.length})</h2>
        <div className="carte mt-3 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="champ">Recherche<input onChange={(e) => definirRecherche(e.target.value)} placeholder="Nom, sigle…" value={recherche} /></label>
          <label className="champ">Ville<input onChange={(e) => definirVille(e.target.value)} value={ville} /></label>
          <label className="champ">Type d’établissement<input onChange={(e) => definirTypeEtablissement(e.target.value)} value={typeEtablissement} /></label>
          <label className="champ">Statut<select onChange={(e) => definirStatut(e.target.value)} value={statut}><option value="">Tous</option><option value="ACTIF">Active</option><option value="INACTIF">Inactive</option></select></label>
        </div>
        {chargement ? <p className="mt-4 text-sm text-encre/60">Chargement des universités…</p> : universites.length === 0 ? (
          <p className="carte mt-3 p-5 text-sm text-encre/60">Aucune université ne correspond aux filtres.</p>
        ) : (
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {universites.map((universite) => (
              <article className="carte p-5" key={universite.id_universite}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{universite.nom_complet} <span className="text-safran">({universite.sigle})</span></h3>
                    <p className="mt-1 text-xs text-encre/60">{universite.ville} · {universite.type_etablissement || "Type non précisé"} · Code {universite.code_universite}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${universiteActive(universite.statut) ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{universiteActive(universite.statut) ? "Active" : "Inactive"}</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="bouton-contour !px-3 !py-1.5 text-xs" onClick={() => commencerEdition(universite)} type="button">Modifier</button>
                  <button className="bouton-contour !px-3 !py-1.5 text-xs" onClick={() => void basculerStatut(universite)} type="button">{universiteActive(universite.statut) ? "Désactiver" : "Activer"}</button>
                  <button className="bouton-contour !px-3 !py-1.5 text-xs" onClick={() => void chargerStatistiques(universite.id_universite)} type="button">Statistiques</button>
                </div>
                {statistiques[universite.id_universite] && (
                  <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-bord pt-3 text-xs sm:grid-cols-3">
                    {Object.entries(statistiques[universite.id_universite]).map(([cle, valeur]) => (
                      <div className="rounded-lg bg-sable p-2" key={cle}><dt className="text-encre/55">{cle.replaceAll("_", " ")}</dt><dd className="font-bold">{valeur ?? "—"}</dd></div>
                    ))}
                  </dl>
                )}
                <div className="mt-4 border-t border-bord pt-3">
                  <p className="text-xs font-semibold">Campus ({universite.campus.length})</p>
                  <ul className="mt-1 flex flex-wrap gap-x-3 text-xs text-encre/65">
                    {universite.campus.map((campus) => <li key={campus.id_campus}>{campus.nom_campus}{campus.est_actif ? "" : " (inactif)"}</li>)}
                    {universite.campus.length === 0 && <li>Aucun campus</li>}
                  </ul>
                  <div className="mt-3 flex gap-2">
                    <input aria-label="Nom du nouveau campus" className="min-w-0 flex-1 rounded-xl border border-bord px-3 py-2 text-sm" onChange={(e) => definirCampusNouveau((courant) => ({ ...courant, [universite.id_universite]: e.target.value }))} placeholder="Nom du campus" value={campusNouveau[universite.id_universite] ?? ""} />
                    <button className="bouton-contour !px-3 text-xs" onClick={() => void ajouterCampus(universite)} type="button">Ajouter</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </Coquille>
  );
}
