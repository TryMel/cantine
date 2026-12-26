import { FormEvent, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import { changerActivation, creerCompteCantine, listerEtablissementsAdmin, listerUtilisateurs } from "@/services/serviceAdmin";
import type { EtablissementAdmin, Utilisateur } from "@/types";

export default function UtilisateursAdmin() {
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [etablissements, definirEtablissements] = useState<EtablissementAdmin[]>([]);
  const [utilisateurs, definirUtilisateurs] = useState<Utilisateur[]>([]);
  const [nom, definirNom] = useState("");
  const [email, definirEmail] = useState("");
  const [motDePasse, definirMotDePasse] = useState("");
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(true);

  async function actualiser() {
    const [etabs, users] = await Promise.all([listerEtablissementsAdmin(), listerUtilisateurs()]);
    definirEtablissements(etabs); definirUtilisateurs(users);
  }
  useEffect(() => { void actualiser().catch((cause: unknown) => definirErreur(messageErreur(cause))).finally(() => definirChargement(false)); }, []);

  async function creer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); definirErreur("");
    try { await creerCompteCantine({ nom_complet: nom, email, mot_de_passe: motDePasse }); definirNom(""); definirEmail(""); definirMotDePasse(""); notifier("Compte cantine créé", "succes"); await actualiser(); }
    catch (cause) { definirErreur(messageErreur(cause)); }
  }
  async function basculer(u: Utilisateur) {
    try { await changerActivation(u.id, !u.est_actif); notifier(u.est_actif ? "Compte bloqué" : "Compte réactivé", "info"); await actualiser(); }
    catch (cause) { definirErreur(messageErreur(cause)); }
  }

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="ecole" taille={30} /> Établissements & comptes</h1>
      <h2 className="mt-6 text-lg font-extrabold">Établissements recensés ({etablissements.length})</h2>
      {chargement ? <div className="mt-3"><EtatChargement nombre={2} variante="liste" /></div> : etablissements.length === 0 ? (
        <p className="carte mt-3 p-5 text-sm text-encre/60">Aucun établissement inscrit librement pour le moment.</p>
      ) : (
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {etablissements.map((etab) => (
            <article className="carte p-5" key={etab.id}>
              <div className="flex items-start justify-between gap-2">
                <div><h3 className="font-bold">{etab.nom}</h3><p className="font-mono text-xs text-safran">Tag : #{etab.code_cantine}</p></div>
                <span className="rounded-lg bg-sable px-2 py-1 font-mono text-[11px] font-bold">ID #{etab.id}</span>
              </div>
              <dl className="mt-3 space-y-1.5 border-t border-bord pt-3 text-xs text-encre/70">
                <div className="flex justify-between"><dt className="inline-flex items-center gap-1"><IconeCantine nom="cuisiniere" taille={14} /> idcantine</dt><dd className="font-mono font-semibold">{etab.idcantine ?? "—"} {etab.nom_vendeuse ? `(${etab.nom_vendeuse})` : ""}</dd></div>
                <div className="flex justify-between"><dt className="inline-flex items-center gap-1"><IconeCantine nom="etudiant" taille={14} /> idetudiant ({etab.nb_etudiants})</dt><dd className="font-mono font-semibold">{etab.ids_etudiants.length > 0 ? etab.ids_etudiants.slice(0, 8).join(", ") : "Aucun"}</dd></div>
                <div className="flex justify-between"><dt className="inline-flex items-center gap-1"><IconeCantine nom="telephone" taille={14} /> Contact</dt><dd className="font-semibold">{etab.telephone || "—"}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      )}
      <section className="carte mt-8 p-5">
        <h2 className="flex items-center gap-2 font-bold"><IconeCantine nom="plus" taille={18} /> Ajouter un compte cantine manuellement</h2>
        <form className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={(e) => void creer(e)}>
          <label className="champ">Nom<input onChange={(e) => definirNom(e.target.value)} required value={nom} /></label>
          <label className="champ">Courriel<input onChange={(e) => definirEmail(e.target.value)} required type="email" value={email} /></label>
          <label className="champ">Mot de passe<input minLength={10} onChange={(e) => definirMotDePasse(e.target.value)} required type="password" value={motDePasse} /></label>
          <button className="bouton-primaire sm:col-span-3" type="submit">Créer le compte</button>
        </form>
        {erreur && <p className="message-erreur mt-3">{erreur}</p>}
      </section>
      <h2 className="mt-8 text-lg font-extrabold">Tous les utilisateurs ({utilisateurs.length})</h2>
      <div className="carte mt-3 divide-y divide-bord px-5">
        {utilisateurs.map((u) => (
          <article className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm" key={u.id}>
            <div className="flex items-center gap-2.5">
              <IconeCantine nom={u.role === "ADMIN" ? "reglages" : u.role === "DAME_CANTINE" ? "cuisiniere" : "etudiant"} taille={20} />
              <div>
                <p className="font-semibold">{u.nom_complet}</p>
                <p className="text-xs text-encre/55">{u.matricule_etudiant ? `${u.matricule_etudiant} · ` : ""}{u.code_cantine ? `#${u.code_cantine} · ` : ""}{u.email}</p>
              </div>
            </div>
            <button className="bouton-contour !px-3 !py-1.5 text-xs" onClick={() => void basculer(u)} type="button">{u.est_actif ? "Bloquer" : "Activer"}</button>
          </article>
        ))}
      </div>
    </Coquille>
  );
}
