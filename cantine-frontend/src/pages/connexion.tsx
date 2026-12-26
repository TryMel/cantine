import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, useState } from "react";

import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { connecter as connecterService } from "@/services/serviceAuth";
import { messageErreur } from "@/services/clientApi";
import { routesRole } from "@/utilitaires/constantes/routes";

export default function Connexion() {
  const routeur = useRouter();
  const connecter = utiliserMagasinAuth((etat) => etat.connecter);
  const [email, definirEmail] = useState("");
  const [motDePasse, definirMotDePasse] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  async function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    definirEnCours(true);
    try {
      const jetons = await connecterService(email, motDePasse);
      connecter(jetons);
      await routeur.push(routesRole[jetons.utilisateur.role]);
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-creme px-4 py-10">
      <section className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl shadow-emerald-950/5">
        <Link className="font-black text-feuille" href="/">Cantine.</Link>
        <h1 className="mt-6 text-3xl font-black">Bon retour</h1>
        <p className="mt-2 text-sm text-encre/60">Connectez-vous pour accéder à votre espace.</p>
        <form className="mt-8 space-y-4" onSubmit={soumettre}>
          <label className="champ">
            Adresse courriel
            <input autoComplete="email" onChange={(e) => definirEmail(e.target.value)} required type="email" value={email} />
          </label>
          <label className="champ">
            Mot de passe
            <input autoComplete="current-password" onChange={(e) => definirMotDePasse(e.target.value)} required type="password" value={motDePasse} />
          </label>
          {erreur && <p className="message-erreur" role="alert">{erreur}</p>}
          <button className="bouton-primaire w-full" disabled={enCours} type="submit">
            {enCours ? "Connexion…" : "Se connecter"}
          </button>
        </form>
        <p className="mt-6 text-sm text-encre/65">
          Pas encore de compte ? <Link className="font-semibold text-feuille" href="/inscription">Créer un compte étudiant</Link>
        </p>
      </section>
    </main>
  );
}
