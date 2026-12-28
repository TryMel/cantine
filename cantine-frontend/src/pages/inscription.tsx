import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, useEffect, useMemo, useState } from "react";

import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import { connecter as connecterService, inscrire, inscrireCantine } from "@/services/serviceAuth";
import { listerUniversitesPubliques } from "@/services/servicePublic";
import type { EtablissementPublic } from "@/types";

type RoleInscription = "etudiant" | "cantine";

export default function Inscription() {
  const routeur = useRouter();
  const connecter = utiliserMagasinAuth((etat) => etat.connecter);
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [role, definirRole] = useState<RoleInscription>("etudiant");
  const [universites, definirUniversites] = useState<EtablissementPublic[]>([]);
  const [rechercheUniversite, definirRechercheUniversite] = useState("");
  const [idUniversite, definirIdUniversite] = useState("");
  const [idCampus, definirIdCampus] = useState("");
  const [erreurUniversite, definirErreurUniversite] = useState("");
  const [nom, definirNom] = useState("");
  const [nomCantine, definirNomCantine] = useState("");
  const [email, definirEmail] = useState("");
  const [telephone, definirTelephone] = useState("");
  const [matricule, definirMatricule] = useState("");
  const [codeCantine, definirCodeCantine] = useState("");
  const [codeParrain, definirCodeParrain] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  useEffect(() => {
    if (routeur.isReady && routeur.query.role === "cantine") definirRole("cantine");
    if (routeur.isReady && typeof routeur.query.parrain === "string") definirCodeParrain(routeur.query.parrain.toUpperCase());
  }, [routeur.isReady, routeur.query.role, routeur.query.parrain]);

  useEffect(() => {
    void listerUniversitesPubliques()
      .then((liste) => {
        definirUniversites(liste);
        if (liste.length === 0) definirErreurUniversite("Aucune université active n’est disponible pour l’inscription.");
      })
      .catch((cause: unknown) => definirErreurUniversite(messageErreur(cause)));
  }, []);

  const universitesFiltrees = useMemo(() => {
    const terme = rechercheUniversite.trim().toLocaleLowerCase("fr");
    if (!terme) return universites;
    return universites.filter((universite) =>
      `${universite.nom_complet} ${universite.sigle}`.toLocaleLowerCase("fr").includes(terme)
    );
  }, [universites, rechercheUniversite]);

  const universiteChoisie = universites.find((universite) => String(universite.id_universite) === idUniversite);
  const campusActifs = universiteChoisie?.campus.filter((campus) => campus.est_actif) ?? [];

  async function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    if (!idUniversite) {
      definirErreur("Choisissez une université pour continuer.");
      return;
    }
    definirEnCours(true);
    try {
      const donneesUniversite = {
        id_universite: Number(idUniversite),
        ...(idCampus ? { id_campus: Number(idCampus) } : {})
      };
      if (role === "cantine") {
        const jetons = await inscrireCantine({
          ...donneesUniversite,
          nom_cantine: nomCantine.trim(),
          code_cantine: codeCantine.trim().toUpperCase(),
          nom_complet: nom.trim(),
          telephone: telephone.trim(),
          email: email.trim() || null
        });
        const matriculeCantine = jetons.utilisateur.identifiant_unique;
        if (!matriculeCantine) {
          throw new Error("Le serveur n’a pas attribué de matricule à votre cantine.");
        }
        window.alert(`Notez votre matricule cantine pour vos prochaines connexions : ${matriculeCantine}`);
        connecter(jetons);
        notifier("Votre cantine est ouverte !", "succes");
        await routeur.push("/cantine/tableau-de-bord");
      } else {
        const compte = await inscrire({
          ...donneesUniversite,
          nom_complet: nom.trim(),
          email: email.trim() || null,
          telephone: telephone.trim() || null,
          matricule_etudiant: matricule.trim().toUpperCase() || null,
          code_parrainage_utilise: codeParrain.trim().toUpperCase() || null
        });
        if (!compte.matricule_etudiant) throw new Error("Votre compte a été créé, mais son matricule n’a pas été renvoyé. Contactez l’assistance.");
        const jetons = await connecterService({ matricule_etudiant: compte.matricule_etudiant });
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
      <section className="carte w-full max-w-xl p-6 sm:p-8 animate-apparait">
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
          <label className="champ">
            Rechercher une université
            <input onChange={(e) => definirRechercheUniversite(e.target.value)} placeholder="Nom ou sigle, ex. Université / U..." type="search" value={rechercheUniversite} />
          </label>
          <label className="champ">
            Université <span className="text-corail">*</span>
            <select onChange={(e) => { definirIdUniversite(e.target.value); definirIdCampus(""); }} required value={idUniversite}>
              <option value="">Choisir une université</option>
              {universitesFiltrees.map((universite) => (
                <option key={universite.id_universite} value={universite.id_universite}>
                  {universite.sigle} — {universite.nom_complet} ({universite.ville})
                </option>
              ))}
            </select>
          </label>
          {campusActifs.length > 1 && (
            <label className="champ">
              Campus
              <select onChange={(e) => definirIdCampus(e.target.value)} value={idCampus}>
                <option value="">Choisir un campus (facultatif)</option>
                {campusActifs.map((campus) => <option key={campus.id_campus} value={campus.id_campus}>{campus.nom_campus}</option>)}
              </select>
            </label>
          )}
          {erreurUniversite && <p className="text-sm text-corail" role="status">{erreurUniversite}</p>}
          <label className="champ">Nom complet<input autoComplete="name" onChange={(e) => definirNom(e.target.value)} placeholder="Ex. Awa Koné" required value={nom} /></label>
          {role === "etudiant" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="champ">Téléphone <span className="font-normal text-encre/45">(facultatif)</span><input autoComplete="tel" onChange={(e) => definirTelephone(e.target.value)} placeholder="07 00 00 00 00" type="tel" value={telephone} /></label>
                <label className="champ">Courriel <span className="font-normal text-encre/45">(facultatif)</span><input autoComplete="email" onChange={(e) => definirEmail(e.target.value)} placeholder="awa@exemple.ci" type="email" value={email} /></label>
              </div>
              <label className="champ">Matricule étudiant <span className="font-normal text-encre/45">(facultatif, généré automatiquement si absent)</span><input onChange={(e) => definirMatricule(e.target.value.toUpperCase())} placeholder="Ex. E042" value={matricule} /></label>
              <label className="champ">Code de parrainage <span className="font-normal text-encre/45">(facultatif)</span><input onChange={(e) => definirCodeParrain(e.target.value.toUpperCase())} placeholder="Ex. PAR-AB12C" value={codeParrain} /></label>
            </>
          ) : (
            <>
              <label className="champ">Nom de la cantine<input onChange={(e) => definirNomCantine(e.target.value)} placeholder="Ex. Cantine Chez Tantie Awa" required value={nomCantine} /></label>
              <label className="champ">Code de la cantine<input onChange={(e) => definirCodeCantine(e.target.value.toUpperCase())} placeholder="Ex. SOLEIL1" required value={codeCantine} /></label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="champ">Téléphone<input autoComplete="tel" onChange={(e) => definirTelephone(e.target.value)} placeholder="07 00 00 00 00" required type="tel" value={telephone} /></label>
                <label className="champ">Courriel <span className="font-normal text-encre/45">(facultatif)</span><input autoComplete="email" onChange={(e) => definirEmail(e.target.value)} placeholder="contact@exemple.ci" type="email" value={email} /></label>
              </div>
            </>
          )}
          {erreur && <p className="message-erreur" role="alert">{erreur}</p>}
          <button className="bouton-primaire w-full" disabled={enCours || universites.length === 0} type="submit">{enCours ? "Création…" : role === "cantine" ? "Créer ma cantine" : "Créer mon compte"}</button>
        </form>
      </section>
    </main>
  );
}
