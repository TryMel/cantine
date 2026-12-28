import { useEffect, useState, type FormEvent } from "react";

import { Coquille } from "@/composants/Coquille";
import { IconeCantine } from "@/composants/IconeCantine";
import { messageErreur } from "@/services/clientApi";
import {
  creerAnnoncePlateforme,
  listerAnnoncesAdmin,
  modifierStatutAnnonce
} from "@/services/serviceAdmin";
import type { AnnoncePlateforme } from "@/services/serviceAdmin";

export default function GestionAnnoncesPlateforme() {
  const [annonces, definirAnnonces] = useState<AnnoncePlateforme[]>([]);
  const [titre, definirTitre] = useState("");
  const [contenu, definirContenu] = useState("");
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(true);
  const [enCours, definirEnCours] = useState(false);

  async function actualiser(): Promise<void> {
    definirAnnonces(await listerAnnoncesAdmin());
  }

  useEffect(() => {
    void actualiser()
      .catch((cause: unknown) => definirErreur(messageErreur(cause)))
      .finally(() => definirChargement(false));
  }, []);

  async function publier(evenement: FormEvent<HTMLFormElement>): Promise<void> {
    evenement.preventDefault();
    definirErreur("");
    definirEnCours(true);
    try {
      await creerAnnoncePlateforme({ titre: titre.trim(), contenu: contenu.trim() });
      definirTitre("");
      definirContenu("");
      await actualiser();
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  async function basculer(annonce: AnnoncePlateforme): Promise<void> {
    definirErreur("");
    try {
      await modifierStatutAnnonce(annonce.id, !annonce.est_active);
      await actualiser();
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="file" taille={30} /> Annonces de la plateforme</h1>
      <p className="mt-2 text-sm text-encre/60">Ces communications sont publiées par l’équipe Cantine et affichées aux étudiants.</p>
      {erreur && <p className="message-erreur mt-4" role="alert">{erreur}</p>}

      <section className="carte mt-5 p-5">
        <h2 className="font-extrabold">Publier une annonce</h2>
        <form className="mt-4 grid gap-3" onSubmit={(evenement) => void publier(evenement)}>
          <label className="champ">Titre
            <input maxLength={120} minLength={3} onChange={(evenement) => definirTitre(evenement.target.value)} required value={titre} />
          </label>
          <label className="champ">Message
            <textarea className="min-h-32" maxLength={5000} minLength={3} onChange={(evenement) => definirContenu(evenement.target.value)} required value={contenu} />
          </label>
          <button className="bouton-primaire justify-self-start" disabled={enCours} type="submit">
            {enCours ? "Publication…" : "Publier pour les étudiants"}
          </button>
        </form>
      </section>

      <section className="mt-7">
        <h2 className="text-lg font-extrabold">Annonces publiées ({annonces.length})</h2>
        {chargement ? <p className="mt-3 text-sm text-encre/60">Chargement…</p> : null}
        <div className="mt-3 grid gap-3">
          {annonces.map((annonce) => (
            <article className="carte flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between" key={annonce.id}>
              <div>
                <h3 className="font-extrabold">{annonce.titre}</h3>
                <p className="mt-1 whitespace-pre-wrap text-sm text-encre/70">{annonce.contenu}</p>
                <p className="mt-2 text-xs text-encre/50">{new Date(annonce.cree_le).toLocaleString("fr-FR")}</p>
              </div>
              <button
                className={annonce.est_active ? "bouton-contour" : "bouton-primaire"}
                onClick={() => void basculer(annonce)}
                type="button"
              >
                {annonce.est_active ? "Archiver" : "Réactiver"}
              </button>
            </article>
          ))}
        </div>
      </section>
    </Coquille>
  );
}
