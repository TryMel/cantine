import Image from "next/image";
import { useRouter } from "next/router";
import { FormEvent, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import { modifierMonCompte, obtenirMonCompte, televerserPhotoCompte } from "@/services/serviceCompte";
import type { ProfilCantine, ProfilCompte } from "@/types";

const profilInitial: ProfilCantine = {
  nom_cantine: "",
  description_cantine: "",
  emplacement: "",
  horaires_service: "",
  telephone_reversement: "",
  notifications_commandes: true
};

export default function ProfilCantinePage() {
  const routeur = useRouter();
  const deconnecter = utiliserMagasinAuth((etat) => etat.deconnecter);
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [compte, definirCompte] = useState<ProfilCompte | null>(null);
  const [profil, definirProfil] = useState<ProfilCantine>(profilInitial);
  const [telephone, definirTelephone] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  useEffect(() => {
    void obtenirMonCompte().then((donnees) => {
      definirCompte(donnees);
      definirTelephone(donnees.telephone ?? "");
      definirProfil({ ...profilInitial, ...donnees.profil_cantine });
    }).catch((cause: unknown) => definirErreur(messageErreur(cause)));
  }, []);

  const logoUrl = profil.logo_url ?? compte?.photo_url;
  const logo = logoUrl ? `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}${logoUrl}` : null;

  async function enregistrerProfil(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    definirEnCours(true);
    try {
      const resultat = await modifierMonCompte({ telephone: telephone.trim() || null, profil_cantine: profil });
      definirCompte(resultat);
      definirProfil({ ...profilInitial, ...resultat.profil_cantine });
      notifier("Le profil de votre cantine a été mis à jour.", "succes");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  async function choisirLogo(fichier?: File) {
    if (!fichier) return;
    definirErreur("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(fichier.type) || fichier.size > 3 * 1024 * 1024) {
      definirErreur("Choisissez une image JPG, PNG ou WebP de 3 Mo maximum.");
      return;
    }
    try {
      const resultat = await televerserPhotoCompte(fichier);
      const logo_url = resultat.logo_url ?? resultat.photo_url ?? null;
      definirProfil((courant) => ({ ...courant, logo_url }));
      definirCompte((courant) => courant ? { ...courant, photo_url: logo_url } : courant);
      notifier("Logo de cantine mis à jour.", "succes");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="cuisiniere" taille={30} /> Ma cantine · Mon compte</h1>
      {erreur && <p className="message-erreur mt-4" role="alert">{erreur}</p>}
      <section className="carte mt-5 flex flex-wrap items-center gap-4 p-5">
        <label className="relative flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-bord bg-sable">
          {logo ? <Image alt="Logo de la cantine" className="h-full w-full object-cover" height={80} src={logo} unoptimized width={80} /> : <IconeCantine nom="cuisiniere" taille={36} />}
          <input accept="image/jpeg,image/png,image/webp" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => void choisirLogo(e.target.files?.[0])} type="file" />
        </label>
        <div>
          <h2 className="text-lg font-extrabold">{profil.nom_cantine || compte?.nom_complet || "Ma cantine"}</h2>
          <p className="mt-1 text-xs text-encre/65">Identifiant : <span className="font-mono font-bold">{compte?.identifiant_unique || "Non renseigné"}</span></p>
          <p className="text-xs text-encre/65">Emplacement : {profil.emplacement || "Non renseigné"}</p>
          <p className="mt-1 text-xs text-safran">Touchez le logo pour le modifier.</p>
        </div>
      </section>

      <form className="carte mt-5 grid gap-4 p-5 sm:grid-cols-2" onSubmit={(e) => void enregistrerProfil(e)}>
        <h2 className="text-lg font-extrabold sm:col-span-2">Informations de la cantine</h2>
        <label className="champ">Nom de la cantine<input onChange={(e) => definirProfil({ ...profil, nom_cantine: e.target.value })} required value={profil.nom_cantine ?? ""} /></label>
        <label className="champ">Téléphone de contact<input autoComplete="tel" onChange={(e) => definirTelephone(e.target.value)} type="tel" value={telephone} /></label>
        <label className="champ">Emplacement<input onChange={(e) => definirProfil({ ...profil, emplacement: e.target.value })} placeholder="Ex. Bâtiment B, cour principale" value={profil.emplacement ?? ""} /></label>
        <label className="champ sm:col-span-2">Description et spécialités<textarea onChange={(e) => definirProfil({ ...profil, description_cantine: e.target.value })} rows={3} value={profil.description_cantine ?? ""} /></label>
        <label className="champ sm:col-span-2">Téléphone de reversement<input autoComplete="tel" onChange={(e) => definirProfil({ ...profil, telephone_reversement: e.target.value })} type="tel" value={profil.telephone_reversement ?? ""} /></label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input checked={profil.notifications_commandes ?? true} onChange={(e) => definirProfil({ ...profil, notifications_commandes: e.target.checked })} type="checkbox" /> Recevoir les alertes de nouvelles commandes</label>
        <button className="bouton-primaire sm:col-span-2" disabled={enCours} type="submit">{enCours ? "Enregistrement…" : "Enregistrer les informations"}</button>
      </form>

      <section className="carte mt-5 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-extrabold">Horaires de service</h2>
          <p className="mt-1 text-sm text-encre/60">Planifiez les ouvertures et fermetures depuis le calendrier.</p>
        </div>
        <button className="bouton-contour" onClick={() => void routeur.push("/cantine/horaires")} type="button">Ouvrir le calendrier</button>
      </section>
      <section className="carte mt-5 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-extrabold">Connexion sans mot de passe</h2>
          <p className="mt-1 text-sm text-encre/60">Utilisez votre matricule cantine : <span className="font-mono font-bold">{compte?.identifiant_unique || "Non renseigné"}</span></p>
        </div>
        <button className="bouton-contour text-corail" onClick={() => { deconnecter(); void routeur.push("/connexion"); }} type="button">Me déconnecter</button>
      </section>
    </Coquille>
  );
}
