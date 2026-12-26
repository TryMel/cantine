import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, useEffect, useState } from "react";

import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import { connecter as connecterService, inscrire, inscrireCantine, televerserPhotoProfil } from "@/services/serviceAuth";
import { listerEtablissementsPublics } from "@/services/servicePublic";
import type { EtablissementPublic } from "@/types";

type RoleInscription = "etudiant" | "cantine";

export default function Inscription() {
  const routeur = useRouter();
  const connecter = utiliserMagasinAuth((etat) => etat.connecter);
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [role, definirRole] = useState<RoleInscription>("etudiant");
  const [etablissements, definirEtablissements] = useState<EtablissementPublic[]>([]);
  const [nom, definirNom] = useState("");
  const [telephone, definirTelephone] = useState("");
  const [motDePasse, definirMotDePasse] = useState("");
  const [matricule, definirMatricule] = useState("");
  const [codeCantine, definirCodeCantine] = useState("");
  const [codeParrain, definirCodeParrain] = useState("");
  const [photo, definirPhoto] = useState<File | null>(null);
  const [apercuPhoto, definirApercuPhoto] = useState<string | null>(null);
  const [nomEtablissement, definirNomEtablissement] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  useEffect(() => {
    if (routeur.isReady && routeur.query.role === "cantine") definirRole("cantine");
    if (routeur.isReady && typeof routeur.query.parrain === "string") definirCodeParrain(routeur.query.parrain.toUpperCase());
  }, [routeur.isReady, routeur.query.role, routeur.query.parrain]);

  useEffect(() => {
    void listerEtablissementsPublics().then(definirEtablissements).catch(() => {});
  }, []);

  function choisirPhoto(fichier: File | null) {
    definirPhoto(fichier);
    if (apercuPhoto) URL.revokeObjectURL(apercuPhoto);
    definirApercuPhoto(fichier ? URL.createObjectURL(fichier) : null);
  }

  async function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur(""); definirEnCours(true);
    try {
      if (role === "cantine") {
        const jetons = await inscrireCantine({ nom_etablissement: nomEtablissement.trim(), code_cantine: codeCantine.trim().toUpperCase(), nom_complet: nom.trim(), telephone: telephone.trim(), mot_de_passe: motDePasse });
        connecter(jetons);
        notifier("Votre cantine est ouverte !", "succes");
        await routeur.push("/cantine/tableau-de-bord");
      } else {
        let photoUrl: string | null = null;
        if (photo) photoUrl = await televerserPhotoProfil(photo);
        await inscrire({ nom_complet: nom.trim(), telephone: telephone.trim() || null, photo_url: photoUrl, matricule_etudiant: matricule.trim().toUpperCase(), code_cantine: codeCantine.trim().toUpperCase() || null, code_parrainage_utilise: codeParrain.trim().toUpperCase() || null, mot_de_passe: motDePasse });
        const jetons = await connecterService({ matricule_etudiant: matricule.trim().toUpperCase(), code_cantine: codeCantine.trim().toUpperCase() || undefined, mot_de_passe: motDePasse });
        connecter(jetons);
        notifier("Compte créé ! Bienvenue.", "succes");
        await routeur.push("/etudiant/menu");
      }
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 text-encre">
      <section className="carte w-full max-w-md p-6 sm:p-8 animate-apparait">
        <div className="flex items-center justify-between">
          <Link className="flex items-center gap-2 text-lg font-extrabold" href="/"><IconeCantine nom="cantine" taille={26} /> Cantine</Link>
          <Link className="text-xs font-semibold text-encre/55 hover:text-encre" href="/connexion">Déjà inscrit ?</Link>
        </div>
        <h1 className="mt-5 text-2xl font-extrabold">{role === "cantine" ? "Ouvrir ma cantine" : "Inscription étudiant"}</h1>
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-sable p-1 text-xs font-semibold">
          <button className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${role === "etudiant" ? "bg-white text-encre shadow-sm" : "text-encre/60"}`} onClick={() => { definirRole("etudiant"); definirErreur(""); }} type="button">
            <IconeCantine nom="etudiant" taille={16} /> Étudiant
          </button>
          <button className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${role === "cantine" ? "bg-white text-encre shadow-sm" : "text-encre/60"}`} onClick={() => { definirRole("cantine"); definirErreur(""); }} type="button">
            <IconeCantine nom="cuisiniere" taille={16} /> Cantine
          </button>
        </div>
        <form className="mt-5 space-y-3.5" onSubmit={(e) => void soumettre(e)}>
          {role === "etudiant" ? (
            <>
              <div className="flex items-center gap-4">
                <label className="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-safran bg-creme hover:bg-sable">
                  {apercuPhoto ? <Image alt="Photo profil" className="h-full w-full object-cover" height={64} src={apercuPhoto} unoptimized width={64} /> : <IconeCantine nom="photo" taille={28} />}
                  <input accept="image/jpeg,image/png,image/webp" capture="user" className="sr-only" onChange={(e) => choisirPhoto(e.target.files?.[0] ?? null)} type="file" />
                </label>
                <p className="text-xs text-encre/65">Photo de profil <span className="font-semibold text-encre">(optionnel)</span>.<br />Pratique pour la dame au comptoir.</p>
              </div>
              <label className="champ">Nom complet<input onChange={(e) => definirNom(e.target.value)} placeholder="Ex : Awa Koné" required value={nom} /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="champ">Numéro<input onChange={(e) => definirTelephone(e.target.value)} placeholder="07 00 00 00 00" required type="tel" value={telephone} /></label>
                <label className="champ">Matricule école<input onChange={(e) => definirMatricule(e.target.value.toUpperCase())} placeholder="Ex : E042" required value={matricule} /></label>
              </div>
              <label className="champ">
                École / Tag cantine
                <input list="etabs-inscription" onChange={(e) => definirCodeCantine(e.target.value.toUpperCase())} placeholder="Ex : CAMPUS1" value={codeCantine} />
                <datalist id="etabs-inscription">{etablissements.map((etab) => <option key={etab.id} value={etab.code_cantine}>{etab.nom}</option>)}</datalist>
              </label>
              <label className="champ">Code parrainage <span className="font-normal text-encre/45">(optionnel, +100 FCFA)</span><input onChange={(e) => definirCodeParrain(e.target.value.toUpperCase())} placeholder="Ex : PAR-AB12C" value={codeParrain} /></label>
            </>
          ) : (
            <>
              <label className="champ">Nom de l&apos;établissement<input onChange={(e) => definirNomEtablissement(e.target.value)} placeholder="Ex : Lycée Soleil" required value={nomEtablissement} /></label>
              <label className="champ">Code cantine marchand<input onChange={(e) => definirCodeCantine(e.target.value.toUpperCase())} placeholder="Ex : SOLEIL1" required value={codeCantine} /></label>
              <label className="champ">Nom de la vendeuse<input onChange={(e) => definirNom(e.target.value)} placeholder="Ex : Maman Aïcha" required value={nom} /></label>
              <label className="champ">Numéro de téléphone<input onChange={(e) => definirTelephone(e.target.value)} placeholder="07 00 00 00 00" required type="tel" value={telephone} /></label>
            </>
          )}
          <label className="champ">Mot de passe (6 caractères min.)<input autoComplete="new-password" minLength={6} onChange={(e) => definirMotDePasse(e.target.value)} placeholder="••••••" required type="password" value={motDePasse} /></label>
          {erreur && <p className="message-erreur" role="alert">{erreur}</p>}
          <button className="bouton-primaire w-full" disabled={enCours} type="submit">{enCours ? "Création…" : role === "cantine" ? "Créer ma cantine" : "Créer mon compte"}</button>
        </form>
      </section>
    </main>
  );
}
