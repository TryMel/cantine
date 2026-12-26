import { FormEvent, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { creerCompteCantine, changerActivation, listerUtilisateurs } from "@/services/serviceAdmin";
import { messageErreur } from "@/services/clientApi";
import type { Utilisateur } from "@/types";

export default function UtilisateursAdmin() {
  const [utilisateurs, definirUtilisateurs] = useState<Utilisateur[]>([]);
  const [nom, definirNom] = useState("");
  const [email, definirEmail] = useState("");
  const [motDePasse, definirMotDePasse] = useState("");
  const [erreur, definirErreur] = useState("");
  const [succes, definirSucces] = useState("");
  const [chargement, definirChargement] = useState(true);

  async function actualiser() {
    definirUtilisateurs(await listerUtilisateurs());
  }

  useEffect(() => {
    void actualiser()
      .catch((cause: unknown) => definirErreur(messageErreur(cause)))
      .finally(() => definirChargement(false));
  }, []);

  async function creer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    definirSucces("");
    try {
      await creerCompteCantine({ nom_complet: nom, email, mot_de_passe: motDePasse });
      definirNom("");
      definirEmail("");
      definirMotDePasse("");
      definirSucces("Le compte cantine a été créé.");
      await actualiser();
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function basculer(utilisateur: Utilisateur) {
    try {
      await changerActivation(utilisateur.id, !utilisateur.est_actif);
      await actualiser();
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  return (
    <Coquille>
      <p className="etiquette">Comptes</p><h1 className="titre-page">Utilisateurs</h1>
      <section className="mt-6 rounded-3xl bg-white p-6">
        <h2 className="text-xl font-bold">Créer un compte dame de cantine</h2>
        <form className="mt-4 grid gap-4 sm:grid-cols-3" onSubmit={(evenement) => void creer(evenement)}>
          <label className="champ">Nom complet<input onChange={(e) => definirNom(e.target.value)} required value={nom} /></label>
          <label className="champ">Adresse courriel<input onChange={(e) => definirEmail(e.target.value)} required type="email" value={email} /></label>
          <label className="champ">Mot de passe<input minLength={10} onChange={(e) => definirMotDePasse(e.target.value)} required type="password" value={motDePasse} /></label>
          <button className="bouton-primaire sm:col-span-3" type="submit">Créer le compte</button>
        </form>
        {erreur && <p className="message-erreur mt-4">{erreur}</p>}
        {succes && <p className="message-succes mt-4">{succes}</p>}
      </section>
      <h2 className="mt-9 text-xl font-bold">Comptes existants</h2>
      {chargement ? <div className="mt-4"><EtatChargement /></div> : (
        <div className="mt-4 divide-y divide-emerald-950/10 rounded-3xl bg-white px-5">
          {utilisateurs.map((utilisateur) => (
            <article className="flex flex-wrap items-center justify-between gap-3 py-4" key={utilisateur.id}>
              <div><p className="font-semibold">{utilisateur.nom_complet}</p><p className="text-sm text-encre/55">{utilisateur.email} · {utilisateur.role}</p></div>
              <button className="rounded-xl border border-emerald-950/15 px-4 py-2 text-sm font-semibold" onClick={() => void basculer(utilisateur)} type="button">{utilisateur.est_actif ? "Bloquer" : "Activer"}</button>
            </article>
          ))}
        </div>
      )}
    </Coquille>
  );
}
