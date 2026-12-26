import { FormEvent, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { clientApi, messageErreur } from "@/services/clientApi";
import {
  obtenirEtatAchatsDirects,
  obtenirHeureLimite,
  modifierEtatAchatsDirects,
  modifierHeureLimite
} from "@/services/serviceAdmin";
import { listerCategories } from "@/services/servicePlat";
import type { Categorie } from "@/types";

export default function ParametresAdmin() {
  const [heure, definirHeure] = useState("20:00");
  const [achatsDirectsActifs, definirAchatsDirectsActifs] = useState(true);
  const [categories, definirCategories] = useState<Categorie[]>([]);
  const [nouvelleCategorie, definirNouvelleCategorie] = useState("");
  const [erreur, definirErreur] = useState("");
  const [succes, definirSucces] = useState("");

  async function actualiserCategories() {
    definirCategories(await listerCategories());
  }

  useEffect(() => {
    void Promise.all([obtenirHeureLimite(), listerCategories(), obtenirEtatAchatsDirects()])
      .then(([heureLimite, listeCategories, achatsDirects]) => {
        definirHeure(heureLimite);
        definirCategories(listeCategories);
        definirAchatsDirectsActifs(achatsDirects);
      })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)));
  }, []);

  async function enregistrerHeure(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    try {
      await modifierHeureLimite(heure);
      definirSucces("L'heure limite a été mise à jour.");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function ajouterCategorie(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    try {
      await clientApi.post("/api/v1/plats/categories", { nom: nouvelleCategorie });
      definirNouvelleCategorie("");
      definirSucces("La catégorie a été ajoutée.");
      await actualiserCategories();
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function basculerAchatsDirects(actif: boolean) {
    definirErreur("");
    try {
      await modifierEtatAchatsDirects(actif);
      definirAchatsDirectsActifs(actif);
      definirSucces(actif ? "Les achats directs sont activés." : "Les achats directs sont désactivés.");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  return (
    <Coquille>
      <p className="etiquette">Configuration</p><h1 className="titre-page">Paramètres système</h1>
      {erreur && <p className="message-erreur mt-5">{erreur}</p>}
      {succes && <p className="message-succes mt-5">{succes}</p>}
      <section className="mt-6 max-w-2xl rounded-3xl bg-white p-6">
        <h2 className="text-xl font-bold">Réservation pour demain</h2>
        <p className="mt-2 text-sm text-encre/60">Les commandes du lendemain ferment à l&apos;heure définie ci-dessous.</p>
        <form className="mt-5 flex flex-wrap items-end gap-4" onSubmit={(evenement) => void enregistrerHeure(evenement)}>
          <label className="champ">Heure limite<input onChange={(e) => definirHeure(e.target.value)} required type="time" value={heure} /></label>
          <button className="bouton-primaire" type="submit">Enregistrer</button>
        </form>
      </section>
      <section className="mt-6 max-w-2xl rounded-3xl bg-white p-6">
        <h2 className="text-xl font-bold">Achats directs du jour</h2>
        <p className="mt-2 text-sm text-encre/60">Contrôle global des commandes pour les repas disponibles aujourd&apos;hui.</p>
        <label className="mt-4 flex items-center gap-3 font-semibold">
          <input checked={achatsDirectsActifs} onChange={(e) => void basculerAchatsDirects(e.target.checked)} type="checkbox" />
          Autoriser les achats directs
        </label>
      </section>
      <section className="mt-6 max-w-2xl rounded-3xl bg-white p-6">
        <h2 className="text-xl font-bold">Catégories de plats</h2>
        <ul className="my-4 flex flex-wrap gap-2">{categories.map((categorie) => <li className="rounded-full bg-emerald-50 px-3 py-1 text-sm" key={categorie.id}>{categorie.nom}</li>)}</ul>
        <form className="flex flex-wrap gap-3" onSubmit={(evenement) => void ajouterCategorie(evenement)}>
          <input aria-label="Nouvelle catégorie" className="min-w-0 flex-1 rounded-xl border border-emerald-950/15 px-4 py-3" maxLength={100} onChange={(e) => definirNouvelleCategorie(e.target.value)} required value={nouvelleCategorie} />
          <button className="bouton-primaire" type="submit">Ajouter</button>
        </form>
      </section>
    </Coquille>
  );
}
