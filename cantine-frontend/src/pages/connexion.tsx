import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, useEffect, useState } from "react";

import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { connecter as connecterService } from "@/services/serviceAuth";
import { listerEtablissementsPublics } from "@/services/servicePublic";
import type { EtablissementPublic } from "@/types";
import { routesRole } from "@/utilitaires/constantes/routes";

type ModeConnexion = "ETUDIANT" | "CANTINE" | "ADMIN";

export default function Connexion() {
  const routeur = useRouter();
  const connecter = utiliserMagasinAuth((etat) => etat.connecter);
  const [mode, definirMode] = useState<ModeConnexion>("ETUDIANT");
  const [etablissements, definirEtablissements] = useState<EtablissementPublic[]>([]);
  const [matricule, definirMatricule] = useState("");
  const [codeCantine, definirCodeCantine] = useState("");
  const [email, definirEmail] = useState("");
  const [motDePasse, definirMotDePasse] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  useEffect(() => {
    void listerEtablissementsPublics().then(definirEtablissements).catch(() => {});
  }, []);

  async function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur(""); definirEnCours(true);
    try {
      const payload =
        mode === "ETUDIANT"
          ? { matricule_etudiant: matricule.trim(), code_cantine: codeCantine.trim(), mot_de_passe: motDePasse }
          : mode === "CANTINE"
            ? { code_cantine: codeCantine.trim(), mot_de_passe: motDePasse }
            : { email: email.trim(), mot_de_passe: motDePasse };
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
    { id: "CANTINE", icone: "cuisiniere", label: "Cantine" },
    { id: "ADMIN", icone: "reglages", label: "Admin" }
  ];

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 text-encre">
      <section className="carte w-full max-w-md p-6 sm:p-8 animate-apparait">
        <div className="flex items-center justify-between">
          <Link className="flex items-center gap-2 text-lg font-extrabold" href="/"><IconeCantine nom="cantine" taille={26} /> Cantine</Link>
          <Link className="text-xs font-semibold text-encre/55 hover:text-encre" href="/bienvenue">Découvrir</Link>
        </div>
        <h1 className="mt-5 text-2xl font-extrabold">Connexion</h1>
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-sable p-1 text-xs font-semibold">
          {onglets.map((item) => (
            <button className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 transition ${mode === item.id ? "bg-white text-encre shadow-sm" : "text-encre/60 hover:text-encre"}`} key={item.id} onClick={() => { definirMode(item.id); definirErreur(""); }} type="button">
              <IconeCantine nom={item.icone} taille={15} /> {item.label}
            </button>
          ))}
        </div>
        <form className="mt-5 space-y-4" onSubmit={(e) => void soumettre(e)}>
          {mode === "ETUDIANT" && (
            <>
              <label className="champ">Matricule école (réduit)<input autoComplete="username" onChange={(e) => definirMatricule(e.target.value)} placeholder="Ex : E042" required value={matricule} /></label>
              <label className="champ">
                Tag cantine
                <input list="liste-tags-cantine" onChange={(e) => definirCodeCantine(e.target.value.toUpperCase())} placeholder="Ex : CAMPUS1" required value={codeCantine} />
                <datalist id="liste-tags-cantine">{etablissements.map((etab) => <option key={etab.id} value={etab.code_cantine}>{etab.nom}</option>)}</datalist>
              </label>
            </>
          )}
          {mode === "CANTINE" && (
            <label className="champ">Code cantine marchand<input autoComplete="username" onChange={(e) => definirCodeCantine(e.target.value.toUpperCase())} placeholder="Ex : CAMPUS1" required value={codeCantine} /></label>
          )}
          {mode === "ADMIN" && (
            <label className="champ">Adresse courriel<input autoComplete="email" onChange={(e) => definirEmail(e.target.value)} placeholder="admin@domaine.com" required type="email" value={email} /></label>
          )}
          <label className="champ">Mot de passe<input autoComplete="current-password" onChange={(e) => definirMotDePasse(e.target.value)} placeholder="••••••" required type="password" value={motDePasse} /></label>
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
