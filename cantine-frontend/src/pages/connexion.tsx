import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, useState } from "react";

import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { connecter as connecterService } from "@/services/serviceAuth";
import { routesRole } from "@/utilitaires/constantes/routes";

type ModeConnexion = "ETUDIANT" | "CANTINE";

export default function Connexion() {
  const routeur = useRouter();
  const connecter = utiliserMagasinAuth((etat) => etat.connecter);
  const [mode, definirMode] = useState<ModeConnexion>("ETUDIANT");
  const [matricule, definirMatricule] = useState("");
  const [matriculeCantine, definirMatriculeCantine] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  async function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur(""); definirEnCours(true);
    try {
      const payload =
        mode === "ETUDIANT"
          ? { matricule_etudiant: matricule.trim().toUpperCase() }
          : { identifiant_unique: matriculeCantine.trim().toUpperCase() };
      const jetons = await connecterService(payload);
      connecter(jetons);
      const retour = typeof routeur.query.retour === "string" && routeur.query.retour.startsWith("/") ? routeur.query.retour : routesRole[jetons.utilisateur.role];
      await routeur.push(retour);
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  const onglets: { id: ModeConnexion; icone: NomIcone; label: string }[] = [
    { id: "ETUDIANT", icone: "etudiant", label: "Étudiant" },
    { id: "CANTINE", icone: "cuisiniere", label: "Cantine" }
  ];

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 text-encre">
      <section className="carte w-full max-w-md p-6 sm:p-8 animate-apparait">
        <div className="flex items-center justify-between">
          <Link className="text-lg font-extrabold" href="/">Cantine</Link>
          <Link className="text-xs font-semibold text-encre/55 hover:text-encre" href="/bienvenue">Découvrir</Link>
        </div>
        <h1 className="mt-5 text-2xl font-extrabold">Connexion</h1>
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-sable p-1 text-xs font-semibold">
          {onglets.map((item) => (
            <button className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 transition ${mode === item.id ? "bg-white text-encre shadow-sm" : "text-encre/60 hover:text-encre"}`} key={item.id} onClick={() => { definirMode(item.id); definirErreur(""); }} type="button">
              <IconeCantine nom={item.icone} taille={15} /> {item.label}
            </button>
          ))}
        </div>
        <form className="mt-5 space-y-4" onSubmit={(e) => void soumettre(e)}>
          {mode === "ETUDIANT" && (
            <label className="champ">Matricule étudiant<input autoComplete="username" maxLength={5} onChange={(e) => definirMatricule(e.target.value.toUpperCase())} placeholder="Ex : AK482" required value={matricule} /></label>
          )}
          {mode === "CANTINE" && (
            <label className="champ">Matricule cantine<input autoComplete="username" onChange={(e) => definirMatriculeCantine(e.target.value.toUpperCase())} placeholder="Ex : CANT-2026-AB12CD34" required value={matriculeCantine} /></label>
          )}
          {erreur && <p className="message-erreur" role="alert">{erreur}</p>}
          <button className="bouton-primaire w-full" disabled={enCours} type="submit">{enCours ? "Connexion…" : "Se connecter"}</button>
        </form>
        <p className="mt-5 text-center text-sm text-encre/65">
          Pas encore de compte ?{" "}
          <Link className="font-semibold text-safran hover:underline" href={mode === "CANTINE" ? "/inscription?role=cantine" : "/inscription?role=etudiant"}>Créer un compte</Link>
        </p>
      </section>
    </main>
  );
}
