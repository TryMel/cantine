import Image from "next/image";
import { useRouter } from "next/router";
import { FormEvent, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import { obtenirOptionsProfilEtudiant, obtenirParrainage } from "@/services/serviceAuth";
import { modifierMonCompte, obtenirMonCompte, televerserPhotoCompte } from "@/services/serviceCompte";
import type { InfosParrainage, ProfilCompte, ProfilEtudiant } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";
import { appliquerThemeInterface } from "@/utilitaires/theme";
import type { OptionsProfilEtudiant } from "@/types";

const profilInitial: ProfilEtudiant = {
  filiere: "",
  niveau: "",
  preferences_alimentaires: "",
  allergies: "",
  groupe_sanguin: null,
  alias_recuperation: null,
  theme_prefere: "SYSTEME",
  notifications_actives: true
};

export default function ProfilEtudiantPage() {
  const routeur = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const deconnecter = utiliserMagasinAuth((etat) => etat.deconnecter);
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [compte, definirCompte] = useState<ProfilCompte | null>(null);
  const [profil, definirProfil] = useState<ProfilEtudiant>(profilInitial);
  const [telephone, definirTelephone] = useState("");
  const [parrainage, definirParrainage] = useState<InfosParrainage | null>(null);
  const [optionsProfil, definirOptionsProfil] = useState<OptionsProfilEtudiant | null>(null);
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  useEffect(() => {
    void obtenirMonCompte().then((donnees) => {
      definirCompte(donnees);
      definirTelephone(donnees.telephone ?? "");
      definirProfil({ ...profilInitial, ...donnees.profil_etudiant });
      appliquerThemeInterface(donnees.profil_etudiant?.theme_prefere ?? "SYSTEME");
    }).catch((cause: unknown) => definirErreur(messageErreur(cause)));
    void obtenirOptionsProfilEtudiant()
      .then(definirOptionsProfil)
      .catch((cause: unknown) => definirErreur(messageErreur(cause)));
    void obtenirParrainage().then(definirParrainage).catch(() => {});
  }, []);

  const photoUrl = compte?.profil_etudiant?.photo_profil_url ?? compte?.photo_url;
  const photo = photoUrl ? `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}${photoUrl}` : null;

  async function enregistrerProfil(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    definirEnCours(true);
    try {
      const resultat = await modifierMonCompte({ telephone: telephone.trim() || null, profil_etudiant: profil });
      definirCompte(resultat);
      appliquerThemeInterface(profil.theme_prefere ?? "SYSTEME");
      notifier("Votre profil a été mis à jour.", "succes");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  async function choisirPhoto(fichier?: File) {
    if (!fichier) return;
    definirErreur("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(fichier.type) || fichier.size > 3 * 1024 * 1024) {
      definirErreur("Choisissez une image JPG, PNG ou WebP de 3 Mo maximum.");
      return;
    }
    try {
      const resultat = await televerserPhotoCompte(fichier);
      const photo_profil_url = resultat.photo_url ?? resultat.logo_url ?? null;
      const nouveauProfil = { ...profil, photo_profil_url };
      definirProfil(nouveauProfil);
      definirCompte((courant) => courant ? { ...courant, photo_url: photo_profil_url, profil_etudiant: nouveauProfil } : courant);
      notifier("Photo de profil mise à jour.", "succes");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function copierCode() {
    if (!parrainage?.code_parrainage) return;
    try { await navigator.clipboard.writeText(parrainage.code_parrainage); notifier("Code de parrainage copié !", "succes"); }
    catch { notifier("Copie impossible.", "erreur"); }
  }

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="profil" taille={30} /> Mon compte étudiant</h1>
      {erreur && <p className="message-erreur mt-4" role="alert">{erreur}</p>}
      <section className="carte mt-5 flex flex-wrap items-center gap-4 p-5">
        <label className="relative flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-bord bg-sable">
          {photo ? <Image alt="Photo de profil" className="h-full w-full object-cover" height={80} src={photo} unoptimized width={80} /> : <IconeCantine nom="etudiant" taille={36} />}
          <input accept="image/jpeg,image/png,image/webp" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => void choisirPhoto(e.target.files?.[0])} type="file" />
        </label>
        <div>
          <h2 className="text-lg font-extrabold">{compte?.nom_complet ?? utilisateur?.nom_complet}</h2>
          <p className="mt-1 text-xs text-encre/65">Identifiant : <span className="font-mono font-bold">{compte?.identifiant_unique || "Non renseigné"}</span></p>
          <p className="text-xs text-encre/65">Matricule étudiant : <span className="font-mono font-bold">{compte?.matricule_etudiant || utilisateur?.matricule_etudiant || "Non renseigné"}</span></p>
          <p className="mt-1 text-xs text-safran">Touchez la photo pour la modifier.</p>
        </div>
      </section>

      <form className="carte mt-5 grid gap-4 p-5 sm:grid-cols-2" onSubmit={(e) => void enregistrerProfil(e)}>
        <h2 className="text-lg font-extrabold sm:col-span-2">Informations personnelles</h2>
        <label className="champ">Téléphone<input autoComplete="tel" onChange={(e) => definirTelephone(e.target.value)} type="tel" value={telephone} /></label>
        <label className="champ">Niveau d’étude<select onChange={(e) => definirProfil({ ...profil, niveau: e.target.value, filiere: (optionsProfil?.filieres_par_niveau[e.target.value] ?? []).includes(profil.filiere ?? "") ? profil.filiere : "" })} value={profil.niveau ?? ""}><option value="">Choisir un niveau</option>{(optionsProfil?.niveaux ?? []).map((niveau) => <option key={niveau} value={niveau}>{niveau}</option>)}</select></label>
        <label className="champ">Filière<select disabled={!profil.niveau} onChange={(e) => definirProfil({ ...profil, filiere: e.target.value })} value={profil.filiere ?? ""}><option value="">Choisir une filière</option>{[...new Set([...(optionsProfil?.filieres_par_niveau[profil.niveau ?? ""] ?? []), ...(profil.filiere ? [profil.filiere] : [])])].map((filiere) => <option key={filiere} value={filiere}>{filiere}</option>)}</select></label>
        <label className="champ">Groupe sanguin<select onChange={(e) => definirProfil({ ...profil, groupe_sanguin: e.target.value || null })} value={profil.groupe_sanguin ?? ""}><option value="">Non renseigné</option>{(optionsProfil?.groupes_sanguins ?? []).map((groupe) => <option key={groupe} value={groupe}>{groupe}</option>)}</select></label>
        <label className="champ">Alias de réception de tickets<input autoCapitalize="characters" maxLength={30} onChange={(e) => definirProfil({ ...profil, alias_recuperation: e.target.value.toUpperCase() || null })} placeholder="Ex. AWA2026" value={profil.alias_recuperation ?? ""} /></label>
        <label className="champ">Thème préféré<select onChange={(e) => { const theme = e.target.value as ProfilEtudiant["theme_prefere"]; definirProfil({ ...profil, theme_prefere: theme }); appliquerThemeInterface(theme ?? "SYSTEME"); }} value={profil.theme_prefere ?? "SYSTEME"}><option value="SYSTEME">Selon l’appareil</option><option value="CLAIR">Clair</option><option value="SOMBRE">Sombre</option></select></label>
        <label className="champ">Préférences alimentaires<select multiple onChange={(e) => definirProfil({ ...profil, preferences_alimentaires: Array.from(e.currentTarget.selectedOptions, (option) => option.value).join(", ") })} size={Math.min(5, optionsProfil?.preferences_alimentaires.length ?? 5)} value={(profil.preferences_alimentaires ?? "").split(",").map((valeur) => valeur.trim()).filter(Boolean)}>{(optionsProfil?.preferences_alimentaires ?? []).map((preference) => <option key={preference} value={preference}>{preference}</option>)}</select></label>
        <label className="champ">Allergies alimentaires<select multiple onChange={(e) => definirProfil({ ...profil, allergies: Array.from(e.currentTarget.selectedOptions, (option) => option.value).join(", ") })} size={Math.min(5, optionsProfil?.allergies.length ?? 5)} value={(profil.allergies ?? "").split(",").map((valeur) => valeur.trim()).filter(Boolean)}>{(optionsProfil?.allergies ?? []).map((allergie) => <option key={allergie} value={allergie}>{allergie}</option>)}</select></label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input checked={profil.notifications_actives ?? true} onChange={(e) => definirProfil({ ...profil, notifications_actives: e.target.checked })} type="checkbox" /> Recevoir les rappels de réservation</label>
        <button className="bouton-primaire sm:col-span-2" disabled={enCours} type="submit">{enCours ? "Enregistrement…" : "Enregistrer mon profil"}</button>
      </form>

      <section className="carte mt-5 p-5">
        <h2 className="text-lg font-extrabold">Connexion par matricule</h2>
        <p className="mt-1 text-sm text-encre/65">Votre matricule suffit pour vous connecter. Gardez-le confidentiel.</p>
        <button className="bouton-contour mt-4 text-corail" onClick={() => { deconnecter(); appliquerThemeInterface("SYSTEME"); void routeur.push("/connexion"); }} type="button">Me déconnecter</button>
      </section>

      <section className="carte mt-5 p-5">
        <h2 className="flex items-center gap-2 text-lg font-extrabold"><IconeCantine nom="parrainage" taille={22} /> Parrainage</h2>
        <p className="mt-1 text-sm text-encre/65">Gagnez des bonus en invitant vos amis.</p>
        {parrainage ? (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-safran bg-creme px-4 py-3">
              <span className="font-mono text-lg font-bold tracking-wider text-safran">{parrainage.code_parrainage}</span>
              <button className="bouton-contour !px-3 !py-1.5 text-xs" onClick={() => void copierCode()} type="button"><IconeCantine nom="copier" taille={14} /> Copier</button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-sable p-3"><p className="font-mono text-xl font-extrabold text-basilic tabular-nums">{formaterMonnaie(parrainage.bonus_parrainage)}</p><p className="text-xs text-encre/60">Bonus disponible</p></div>
              <div className="rounded-xl bg-sable p-3"><p className="font-mono text-xl font-extrabold tabular-nums">{parrainage.nb_filleuls}</p><p className="text-xs text-encre/60">Amis parrainés</p></div>
            </div>
            {parrainage.filleuls.length > 0 && <ul className="space-y-1 border-t border-bord pt-3 text-xs text-encre/70">{parrainage.filleuls.slice(0, 5).map((filleul, index) => <li className="flex justify-between" key={index}><span>{filleul.nom}</span><span>{filleul.cree_le.slice(0, 10)}</span></li>)}</ul>}
          </div>
        ) : <p className="mt-4 text-sm text-encre/50">Les informations de parrainage ne sont pas disponibles.</p>}
      </section>
    </Coquille>
  );
}
