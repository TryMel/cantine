import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, useState } from "react";

import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { inscrire } from "@/services/serviceAuth";
import { messageErreur } from "@/services/clientApi";

export default function Inscription() {
  const routeur = useRouter();
  const [nom, definirNom] = useState("");
  const [email, definirEmail] = useState("");
  const [matricule, definirMatricule] = useState("");
  const [motDePasse, definirMotDePasse] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);
  const connecter = utiliserMagasinAuth((etat) => etat.connecter);

  async function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    definirEnCours(true);
    try {
      await inscrire({
        nom_complet: nom,
        email,
        matricule_etudiant: matricule.trim() || null,
        mot_de_passe: motDePasse
      });
      const { connecter: connexionService } = await import("@/services/serviceAuth");
      connecter(await connexionService(email, motDePasse));
      await routeur.push("/etudiant/menu");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-creme px-4 py-10">
      <section className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-xl shadow-emerald-950/5">
        <Link className="font-black text-feuille" href="/">Cantine.</Link>
        <h1 className="mt-6 text-3xl font-black">Créer un compte étudiant</h1>
        <form className="mt-8 space-y-4" onSubmit={soumettre}>
          <label className="champ">Nom complet<input autoComplete="name" onChange={(e) => definirNom(e.target.value)} required value={nom} /></label>
          <label className="champ">Adresse courriel<input autoComplete="email" onChange={(e) => definirEmail(e.target.value)} required type="email" value={email} /></label>
          <label className="champ">Matricule étudiant<input onChange={(e) => definirMatricule(e.target.value)} value={matricule} /></label>
          <label className="champ">Mot de passe (10 caractères minimum)<input autoComplete="new-password" minLength={10} onChange={(e) => definirMotDePasse(e.target.value)} required type="password" value={motDePasse} /></label>
          {erreur && <p className="message-erreur" role="alert">{erreur}</p>}
          <button className="bouton-primaire w-full" disabled={enCours} type="submit">{enCours ? "Création…" : "Créer mon compte"}</button>
        </form>
        <p className="mt-6 text-sm text-encre/65">Déjà inscrit ? <Link className="font-semibold text-feuille" href="/connexion">Se connecter</Link></p>
      </section>
    </main>
  );
}
